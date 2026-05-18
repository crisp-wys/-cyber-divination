import { NextRequest } from 'next/server';
import { buildSystemPrompt, getToolDefinitions } from '@/lib/systemPrompt';
import { castIching, castZiwei, castAlmanac } from '@/lib/divinationEngine';
import { searchFortuneKnowledge } from '@/lib/ragService';
import type { ChatMessage, ToolCall } from '@/lib/types';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

// 工具执行器
async function executeToolCall(name: string, args: Record<string, unknown>): Promise<string> {
  switch (name) {
    case 'castIching': {
      const result = castIching(
        args.cityName as string,
        args.questionCategory as string
      );
      return JSON.stringify({
        hexagram: result.hexagram,
        transformations: result.hexagramTransformations,
        pillars: result.pillars,
        xunKong: result.xunKong,
        summary: result.summary,
      });
    }
    case 'calculateZiwei': {
      const result = castZiwei(
        args.birthYear as number,
        args.birthMonth as number,
        args.birthDay as number,
        args.birthHour as number,
        args.gender as 'male' | 'female'
      );
      return JSON.stringify({
        ziweiChart: result.ziweiChart,
        pillars: result.pillars,
        summary: result.summary,
      });
    }
    case 'getAlmanac': {
      const result = castAlmanac(args.days as number || 7);
      return JSON.stringify({
        almanac: result.almanac,
        summary: result.summary,
      });
    }
    case 'searchFortuneKnowledge': {
      const result = searchFortuneKnowledge({
        category: args.category as string,
        hexagramIndex: args.hexagramIndex as number | undefined,
        changingLines: args.changingLines as number[] | undefined,
        liuQinShi: args.liuQinShi as string | undefined,
        ziweiStars: args.ziweiStars as string[] | undefined,
      });
      return JSON.stringify(result);
    }
    default:
      return JSON.stringify({ error: `未知工具: ${name}` });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history = [] } = body as {
      message: string;
      history?: ChatMessage[];
    };

    if (!message) {
      return new Response(JSON.stringify({ error: '消息不能为空' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'DeepSeek API Key 未配置' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const tools = getToolDefinitions();
    const systemPrompt = buildSystemPrompt();

    // 构建消息列表
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message },
    ];

    // ===== Round 1: 非流式调用，获取 tool_calls =====
    const round1Response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        tools,
        temperature: 0.7,
        max_tokens: 1024,
        stream: false,
      }),
    });

    if (!round1Response.ok) {
      const errorText = await round1Response.text();
      return new Response(JSON.stringify({ error: `DeepSeek API 错误: ${errorText}` }), {
        status: round1Response.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const round1Data = await round1Response.json();
    const assistantMessage = round1Data.choices[0]?.message;

    // 检查是否有 tool_calls
    if (assistantMessage?.tool_calls && assistantMessage.tool_calls.length > 0) {
      // 将助手消息加入对话
      messages.push({
        role: 'assistant',
        content: assistantMessage.content || '',
        tool_calls: assistantMessage.tool_calls,
      });

      // 执行每个工具调用
      for (const tc of assistantMessage.tool_calls as ToolCall[]) {
        const args = JSON.parse(tc.function.arguments || '{}');
        const result = await executeToolCall(tc.function.name, args);
        messages.push({
          role: 'tool',
          content: result,
          tool_call_id: tc.id,
        });
      }

      // ===== Round 2: 流式调用，生成最终解盘 =====
      const round2Response = await fetch(DEEPSEEK_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages,
          temperature: 0.7,
          max_tokens: 2048,
          stream: true,
        }),
      });

      if (!round2Response.ok) {
        const errorText = await round2Response.text();
        return new Response(JSON.stringify({ error: `DeepSeek API 流式错误: ${errorText}` }), {
          status: round2Response.status,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // 流式转发
      return streamResponse(round2Response);
    }

    // 如果没有 tool_calls，直接非流式返回（AI 可能在反问或澄清）
    const content = assistantMessage?.content || '';

    return new Response(JSON.stringify({ content, toolCalls: null }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(JSON.stringify({ error: '服务器内部错误' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

/** 将 DeepSeek SSE 流转发为客户端 SSE 流 */
function streamResponse(deepseekResponse: Response): Response {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = deepseekResponse.body?.getReader();
      if (!reader) {
        controller.close();
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data: ')) continue;

            const data = trimmed.slice(6);
            if (data === '[DONE]') {
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              continue;
            }

            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta;

              if (delta?.content) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ token: delta.content })}\n\n`)
                );
              }
            } catch {
              // 跳过无法解析的行
            }
          }
        }
      } catch (e) {
        console.error('Stream read error:', e);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
