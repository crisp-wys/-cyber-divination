'use client';

import { useState, useCallback, useRef } from 'react';
import CastingStage from './components/CastingStage';
import ResultStage from './components/ResultStage';
import { getCitiesList } from '@/lib/esotericTools';
import { getFutureAlmanac } from '@/lib/almanac';
import type { DivinationStage, LineType, DayAlmanacEntry } from '@/lib/types';

// 从AI流式输出中解析结构化数据
function parseAIOutput(text: string): Partial<{
  fortuneLabel: string;
  fortuneLevel: string;
  energyLevels: { career: number; wealth: number; emotion: number; social: number };
  career: string;
  wealth: string;
  emotion: string;
  social: string;
  dos: string[];
  donts: string[];
  luckyColors: string[];
  luckyDirections: string[];
}> {
  const result: Record<string, unknown> = {};

  // 提取吉凶标签 e.g. 【枯木逢春，蓄势待发】
  const tagMatch = text.match(/【(.+?)】/);
  if (tagMatch) result.fortuneLabel = tagMatch[1];

  // 提取吉凶等级
  const levelMatch = text.match(/(大吉|小吉|中平|小凶|大凶)/);
  if (levelMatch) result.fortuneLevel = levelMatch[1];

  // 提取评分
  const scorePattern = /事业[：:]?\s*(\d+).*?财富[：:]?\s*(\d+).*?情绪[：:]?\s*(\d+).*?(?:人际|社交)[：:]?\s*(\d+)/s;
  const scoreMatch = text.match(scorePattern);
  if (scoreMatch) {
    result.energyLevels = {
      career: parseInt(scoreMatch[1]) || 50,
      wealth: parseInt(scoreMatch[2]) || 50,
      emotion: parseInt(scoreMatch[3]) || 50,
      social: parseInt(scoreMatch[4]) || 50,
    };
  }

  // 提取各维度内容（按模块标题分块）
  const careerSection = extractSection(text, ['职场运', '事业运', '职场']);
  const wealthSection = extractSection(text, ['财富运', '财运']);
  const emotionSection = extractSection(text, ['情感社交', '情感', '感情']);
  const socialSection = extractSection(text, ['社交', '人际']);

  result.career = careerSection || '待AI解读...';
  result.wealth = wealthSection || '待AI解读...';
  result.emotion = emotionSection || '待AI解读...';
  result.social = socialSection || '待AI解读...';

  // 提取宜忌
  const dos = extractListItems(text, ['宜', '建议', '推荐']);
  const donts = extractListItems(text, ['忌', '避免', '红线', '不宜']);
  result.dos = dos.length > 0 ? dos : ['保持冷静观察', '做好手头的事', '等待时机成熟'];
  result.donts = donts.length > 0 ? donts : ['冲动决策', '轻信他人', '铤而走险'];

  // 提取幸运色和方位
  const colorsMatch = text.match(/幸运(?:穿搭|颜色|色)[：:]\s*(.+?)(?:\n|$)/);
  result.luckyColors = colorsMatch ? colorsMatch[1].split(/[,，、]/).map(s => s.trim()).filter(Boolean) : ['金色', '白色'];

  const dirMatch = text.match(/转运?(?:方位|方向)[：:]\s*(.+?)(?:\n|$)/);
  result.luckyDirections = dirMatch ? dirMatch[1].split(/[,，、]/).map(s => s.trim()).filter(Boolean) : ['东', '南'];

  return result;
}

function extractSection(text: string, headings: string[]): string {
  for (const heading of headings) {
    const pattern = new RegExp(`${heading}[：:]*\\s*\\n([\\s\\S]*?)(?=\\n(?:###|[A-Za-z0-9\\u4e00-\\u9fff]{2,4}[运导]|$))`, 'i');
    const match = text.match(pattern);
    if (match && match[1].trim().length > 10) return match[1].trim();
  }
  return '';
}

function extractListItems(text: string, headings: string[]): string[] {
  for (const heading of headings) {
    const sectionPattern = new RegExp(`${heading}[：:]*\\s*\\n([\\s\\S]*?)(?=\\n(?:###|[A-Za-z\\u4e00-\\u9fff]{2,4}[运导忌]|$))`, 'i');
    const sectionMatch = text.match(sectionPattern);
    if (sectionMatch) {
      const items = sectionMatch[1]
        .split('\n')
        .map(line => line.replace(/^[\d\.\-\+\*\s]+/, '').trim())
        .filter(line => line.length > 2 && line.length < 100);
      if (items.length > 0) return items.slice(0, 5);
    }
  }
  return [];
}

export default function DivinationClient() {
  const [stage, setStage] = useState<DivinationStage>('asking');
  const [cityName, setCityName] = useState('北京');
  const [query, setQuery] = useState('');
  const [almanac, setAlmanac] = useState<DayAlmanacEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [parsedData, setParsedData] = useState<Record<string, unknown>>({});
  const [fullResponse, setFullResponse] = useState('');
  const [castingResult, setCastingResult] = useState<LineType[] | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const cities = getCitiesList();

  // 发送消息到AI
  const sendMessage = useCallback(async (msg: string, lineTypes?: LineType[]) => {
    setIsLoading(true);
    setFullResponse('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let messageContent = msg;

      // 如果有摇卦结果，附加上下文
      if (lineTypes && lineTypes.length === 6) {
        const typeNames = lineTypes.map(t => {
          switch (t) {
            case 'oldYang': return '老阳○';
            case 'youngYang': return '少阳';
            case 'oldYin': return '老阴×';
            case 'youngYin': return '少阴';
          }
        });
        messageContent = `[六爻卦象已生成：${typeNames.join('、')}]\n[起卦城市：${cityName}]\n用户问题：${msg}`;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageContent,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`API错误: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');

      if (contentType?.includes('text/event-stream')) {
        // 流式响应
        const reader = response.body?.getReader();
        if (!reader) throw new Error('无法读取流');

        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedContent = '';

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
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.token) {
                accumulatedContent += parsed.token;
                setFullResponse(prev => prev + parsed.token);
              }
            } catch { /* skip */ }
          }
        }

        // 流式完成，解析结果
        const parsed = parseAIOutput(accumulatedContent);
        setParsedData(parsed);
      } else {
        // 非流式响应（AI在反问）
        const data = await response.json();
        if (data.content) {
          setParsedData({ fortuneLabel: data.content, fortuneLevel: '中平' });
        }
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        console.error('Chat error:', error);
        setParsedData({
          fortuneLabel: '天机暂不可测',
          fortuneLevel: '中平',
          career: '服务暂时不可用，请稍后重试。',
          wealth: '服务暂时不可用，请稍后重试。',
          emotion: '服务暂时不可用，请稍后重试。',
          dos: ['稍后再试', '检查网络', '保持耐心'],
          donts: ['反复刷新', '急躁操作'],
          luckyColors: ['金色'],
          luckyDirections: ['东'],
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [cityName]);

  // 起卦完成回调
  const handleCastingComplete = useCallback((lineTypes: LineType[]) => {
    setCastingResult(lineTypes);
    setStage('result');

    // 加载黄历数据
    const almanacData = getFutureAlmanac(7);
    setAlmanac(almanacData);

    // 自动发送占卜请求
    sendMessage(query, lineTypes);
  }, [query, sendMessage]);

  // 追问
  const handleFollowUp = useCallback((msg: string) => {
    sendMessage(msg, castingResult || undefined);
  }, [sendMessage, castingResult]);

  // 初始提问
  const handleStartCasting = () => {
    if (!query.trim()) return;
    setStage('casting');
  };

  return (
    <div className="min-h-screen bg-[#111] text-[#e0e0e0]">
      <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
        {/* Header */}
        <header className="text-center mb-10">
          <h1
            className="text-4xl sm:text-5xl font-black text-[#d4af37] mb-3 tracking-wider"
            style={{ fontFamily: 'var(--font-zcool)' }}
          >
            赛博占卜智能体
          </h1>
          <p className="text-[#666] text-sm">底层算法硬核专业 · 前端输出通俗白话</p>
          <div className="mt-4 w-16 h-px bg-gradient-to-r from-transparent via-[#d4af37] to-transparent mx-auto" />
        </header>

        {/* Asking Stage */}
        {stage === 'asking' && (
          <div className="max-w-xl mx-auto">
            <div className="bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-6 space-y-5">
              {/* 城市选择 */}
              <div>
                <label className="block text-sm text-[#a0a0a0] mb-2">你所在的城市（用于真太阳时校准）</label>
                <select
                  value={cityName}
                  onChange={e => setCityName(e.target.value)}
                  className="w-full bg-[#222] border border-[#333] rounded-lg px-4 py-2.5 text-[#e0e0e0] focus:outline-none focus:border-[#d4af37]/50"
                >
                  {cities.map(c => (
                    <option key={c.name} value={c.name}>{c.name} ({c.longitude}°E)</option>
                  ))}
                </select>
              </div>

              {/* 问题输入 */}
              <div>
                <label className="block text-sm text-[#a0a0a0] mb-2">
                  你想问什么？（越具体越准）
                </label>
                <textarea
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleStartCasting();
                    }
                  }}
                  placeholder="例如：明天下午的面试能通过吗？&#10;或者：我想看看这个月的整体运势如何？"
                  rows={3}
                  className="w-full bg-[#222] border border-[#333] rounded-lg px-4 py-3 text-[#e0e0e0] placeholder-[#555] focus:outline-none focus:border-[#d4af37]/50 resize-none"
                />
              </div>

              <button
                onClick={handleStartCasting}
                disabled={!query.trim()}
                className={`w-full py-3.5 rounded-xl text-lg font-bold transition-all duration-300 ${
                  query.trim()
                    ? 'bg-gradient-to-r from-[#d4af37] to-[#f0d060] text-[#111] hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] active:scale-[0.98]'
                    : 'bg-[#333] text-[#666] cursor-not-allowed'
                }`}
                style={{ fontFamily: 'var(--font-zcool)' }}
              >
                开 启 天 机
              </button>
            </div>
          </div>
        )}

        {/* Casting Stage */}
        {stage === 'casting' && (
          <CastingStage cityName={cityName} onComplete={handleCastingComplete} />
        )}

        {/* Result Stage */}
        {stage === 'result' && (
          <ResultStage
            data={{
              fortuneLabel: (parsedData.fortuneLabel as string) || '天机推演中...',
              fortuneLevel: (parsedData.fortuneLevel as string) || '中平',
              energyLevels: parsedData.energyLevels as { career: number; wealth: number; emotion: number; social: number } | undefined,
              career: (parsedData.career as string) || (isLoading ? '' : fullResponse),
              wealth: (parsedData.wealth as string) || '',
              emotion: (parsedData.emotion as string) || '',
              social: (parsedData.social as string) || '',
              dos: (parsedData.dos as string[]) || [],
              donts: (parsedData.donts as string[]) || [],
              luckyColors: (parsedData.luckyColors as string[]) || [],
              luckyDirections: (parsedData.luckyDirections as string[]) || [],
            }}
            almanac={almanac}
            isLoading={isLoading}
            onFollowUp={handleFollowUp}
            isChatDisabled={isLoading}
          />
        )}
      </div>
    </div>
  );
}
