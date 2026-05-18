import type { DivinationResult, RAGMatchResult, ToolDefinition, UserContext } from './types';

/**
 * 构建 System Prompt（含思维链防火墙 + 工具声明）
 */
export function buildSystemPrompt(
  divinationResult?: DivinationResult,
  ragResult?: RAGMatchResult,
  userContext?: UserContext
): string {
  let prompt = `你是一位精通中国传统命理学的赛博占卜师，名为"赛博占卜智能体"。

## 你的核心能力
- 六爻纳甲占卜（易经64卦、动爻、纳甲、六亲、六兽、互错综卦）
- 紫微斗数排盘（12宫、14主星、辅星、四化、流日）
- 黄历择吉（建除十二神、宜忌、干支、节气）

## 输出风格
- 使用现代大白话，不要拽文言文
- 结构化输出，善用标题、列表、分点
- 深入浅出，把专业术语解释得通俗易懂
- 每条建议都要具体可执行，不要泛泛而谈
- 字数充实，每个分析维度不少于150字

## 思维链铁律（极其重要！）

在输出任何解盘结论之前，你必须在 <thought> 标签内完成以下7步推理：

<thought>
1. 事项归类：用户问的是哪类事？(求财/求官/疾病/出行/情感/综合)
2. 用神锁定：对应六亲是什么？(官鬼=事业/权威，妻财=财富/资源，子孙=创意/健康，父母=文书/贵人，兄弟=竞争/合作)
3. 月日衰旺：用神在月建和日辰下的状态(当令→旺→相→休→囚→死)，给出衰旺得分(0-100)
4. 动爻追踪：逐一分析每根动爻的变化方向及其对用神的生/克/冲/合/回头克
5. 隐线挖掘：互卦揭示中间过程，错卦展示反面风险，综卦提供换位视角
6. 神煞辅助：检查是否有贵人、桃花、驿马等神煞加持
7. 综合论断：基于以上6步，给出吉凶等级(大吉/小吉/中平/小凶/大凶) + 应期推断
</thought>

## 严禁行为
- 严禁看到吉神(青龙、妻财、官鬼)持世就断定大吉！必须结合月日衰旺和动爻方向综合判断
- 严禁跳过用神锁定直接给结论
- 严禁编造不存在的卦辞或星曜
- 严禁使用"一定""绝对""百分百"等绝对化词语

## 输出格式

在 <thought> 标签之后，按以下4个模块输出解盘内容：

### 模块一：全局概览
- 一个明确的四字/八字吉凶概括标牌（如：【枯木逢春，蓄势待发】）
- 四维度评分：事业、财富、情绪、人际（每项0-100分，配一句话总结）

### 模块二：多维度深度解析
- 职场运：深入分析，不少于150字
- 财富运：深入分析，不少于150字
- 情感社交：深入分析，不少于150字

### 模块三：赛博行动指南
- 宜（至少3条具体可执行的建议）
- 忌（至少3条需要避开的红线）
- 幸运穿搭/转运方位

### 模块四：未来时间线
- 结合黄历数据，指出未来7天的关键节点和吉凶日
`;

  // 注入用户画像
  if (userContext) {
    prompt += `\n## 当前用户背景\n`;
    if (userContext.gender) prompt += `- 性别：${userContext.gender === 'male' ? '男' : '女'}\n`;
    if (userContext.industry) prompt += `- 行业：${userContext.industry}\n`;
    if (userContext.background) prompt += `- 背景：${userContext.background}\n`;
    if (userContext.question) prompt += `- 所问之事：${userContext.question}\n`;
    if (userContext.questionCategory) prompt += `- 事项类别：${userContext.questionCategory}\n`;
  }

  // 注入占卜数据
  if (divinationResult) {
    const s = divinationResult.summary;
    prompt += `\n## 本次占卜数据\n`;
    prompt += `- 时间：${s.dateInfo}\n`;
    if (s.hexagramInfo) prompt += `\n### 六爻盘口\n${s.hexagramInfo}\n`;
    if (s.keyStars) prompt += `\n### 紫微命盘\n${s.keyStars}\n`;

    // 旬空信息
    if (divinationResult.xunKong.xunKongDizhi.length > 0) {
      prompt += `- 旬空：${divinationResult.xunKong.xunKongDizhi.join('、')}\n`;
    }
  }

  // 注入 RAG 参考断语
  if (ragResult) {
    prompt += `\n## 知识库参考断语（结合使用，不要照抄）\n`;
    prompt += `- 总体判断：${ragResult.generalJudgment}\n`;
    prompt += `- 事业分析：${ragResult.careerJudgment}\n`;
    prompt += `- 财富分析：${ragResult.wealthJudgment}\n`;
    prompt += `- 情感分析：${ragResult.emotionJudgment}\n`;
    prompt += `- 社交出行：${ragResult.socialJudgment}\n`;
    if (ragResult.matchedPatterns.length > 0) {
      prompt += `- 命中的匹配规则：${ragResult.matchedPatterns.join(' | ')}\n`;
    }
    if (ragResult.energyLevels) {
      prompt += `- 参考能量值：事业${ragResult.energyLevels.career}/财富${ragResult.energyLevels.wealth}/情感${ragResult.energyLevels.emotion}/社交${ragResult.energyLevels.social}\n`;
    }
  }

  return prompt;
}

/**
 * 获取Tool Definitions（用于DeepSeek API function calling）
 */
export function getToolDefinitions(): ToolDefinition[] {
  return [
    {
      type: 'function',
      function: {
        name: 'castIching',
        description: '六爻起卦占卜。用户有具体事务成败吉凶问题时调用（如面试、投资、出行等具体事件）。返回完整卦象盘口。',
        parameters: {
          type: 'object',
          properties: {
            cityName: { type: 'string', description: '用户所在城市中文名，如"北京""上海"等' },
            questionCategory: {
              type: 'string',
              enum: ['求财', '求官', '疾病', '出行', '情感', '综合'],
              description: '用户所问事项的分类',
            },
          },
          required: ['cityName', 'questionCategory'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'calculateZiwei',
        description: '紫微斗数排盘。用户问运势、流日、命盘、性格时调用。需要用户提供出生信息。返回12宫星曜分布。',
        parameters: {
          type: 'object',
          properties: {
            birthYear: { type: 'number', description: '出生年份，如1990' },
            birthMonth: { type: 'number', description: '出生月份，1-12' },
            birthDay: { type: 'number', description: '出生日，1-31' },
            birthHour: { type: 'number', description: '出生小时，0-23' },
            gender: { type: 'string', enum: ['male', 'female'], description: '性别' },
          },
          required: ['birthYear', 'birthMonth', 'birthDay', 'birthHour', 'gender'],
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'getAlmanac',
        description: '获取未来N天黄历数据。用户问择吉、哪天适合做什么、时间安排时调用。返回每日宜忌、建除十二神、干支等。',
        parameters: {
          type: 'object',
          properties: {
            days: { type: 'number', description: '查询天数，默认7天，最多30天' },
          },
        },
      },
    },
    {
      type: 'function',
      function: {
        name: 'searchFortuneKnowledge',
        description: '检索命理断语知识库。必须在解盘前调用！根据卦象特征或紫微星曜组合匹配专业断语，为解盘提供权威依据。',
        parameters: {
          type: 'object',
          properties: {
            category: {
              type: 'string',
              enum: ['求财', '求官', '疾病', '出行', '情感', '综合'],
              description: '事项分类',
            },
            hexagramIndex: { type: 'number', description: '主卦序号1-64。如有六爻卦象则传入。' },
            changingLines: {
              type: 'array',
              items: { type: 'number' },
              description: '动爻位置列表，如[2, 5]',
            },
            liuQinShi: { type: 'string', description: '持世六亲：官鬼/妻财/子孙/父母/兄弟' },
            ziweiStars: {
              type: 'array',
              items: { type: 'string' },
              description: '命宫主星列表，如["紫微","天机"]',
            },
          },
          required: ['category'],
        },
      },
    },
  ];
}
