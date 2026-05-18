import knowledgeBase from '@/data/fortune_knowledge.json';
import type { RAGMatchResult, RAGSearchParams } from './types';

interface KnowledgeBase {
  hexagrams: Record<string, {
    name: string;
    general: string;
    categories: Record<string, string>;
    actionGuide?: { dos: string[]; donts: string[]; luckyColors: string[]; luckyDirections: string[] };
  }>;
  liuQinShi: Record<string, {
    description: string;
    categories: Record<string, string>;
  }>;
  ziweiStars: Record<string, {
    description: string;
    inMingGong?: string;
    inCaiBo?: string;
    inGuanLu?: string;
    inFuQi?: string;
  }>;
  siHua: Record<string, { meaning: string; advice: string }>;
  combinedPatterns: Array<{
    conditions: Record<string, unknown>;
    match: string;
    levels?: Record<string, number>;
  }>;
  defaults: Record<string, string>;
}

const KB = knowledgeBase as unknown as KnowledgeBase;

/**
 * RAG 检索：精准结构化匹配
 * 作为 AI Tool 被调用，根据盘口特征匹配最相关断语
 */
export function searchFortuneKnowledge(params: RAGSearchParams): RAGMatchResult {
  const category = params.category || '综合';
  const matchedPatterns: string[] = [];
  let hexagramEntry = null;
  let liuQinEntry = null;
  let starEntry = null;
  let combinedMatch = null;

  // Level 1: 主卦匹配
  if (params.hexagramIndex && KB.hexagrams[String(params.hexagramIndex)]) {
    hexagramEntry = KB.hexagrams[String(params.hexagramIndex)];
    matchedPatterns.push(`主卦: ${hexagramEntry.name}`);
  }

  // Level 2: 六亲持世匹配
  if (params.liuQinShi && KB.liuQinShi[params.liuQinShi]) {
    liuQinEntry = KB.liuQinShi[params.liuQinShi];
    matchedPatterns.push(`持世: ${params.liuQinShi}`);
  }

  // Level 3: 紫微星曜匹配
  if (params.ziweiStars && params.ziweiStars.length > 0) {
    const star = params.ziweiStars[0];
    if (KB.ziweiStars[star]) {
      starEntry = KB.ziweiStars[star];
      matchedPatterns.push(`命宫主星: ${star}`);
    }
  }

  // Level 4: 组合模式匹配（最精准）
  for (const pattern of KB.combinedPatterns) {
    const cond = pattern.conditions as Record<string, unknown>;
    let matches = true;
    if (cond.hexagramIndex && cond.hexagramIndex !== params.hexagramIndex) matches = false;
    if (cond.liuQinShi && cond.liuQinShi !== params.liuQinShi) matches = false;
    if (matches) {
      combinedMatch = pattern;
      matchedPatterns.push(`命中组合: ${pattern.match.substring(0, 50)}...`);
      break; // 取第一条命中
    }
  }

  // 构建结果：优先组合 > 卦象 > 六亲 > 星曜 > 默认
  const defaultJudgment = KB.defaults[category] || KB.defaults['综合'];

  const generalJudgment = combinedMatch?.match
    || hexagramEntry?.general
    || liuQinEntry?.description
    || starEntry?.description
    || defaultJudgment;

  const careerJudgment = hexagramEntry?.categories?.['求官']
    || liuQinEntry?.categories?.['求官']
    || starEntry?.inGuanLu
    || defaultJudgment;

  const wealthJudgment = hexagramEntry?.categories?.['求财']
    || liuQinEntry?.categories?.['求财']
    || starEntry?.inCaiBo
    || defaultJudgment;

  const emotionJudgment = hexagramEntry?.categories?.['情感']
    || liuQinEntry?.categories?.['情感']
    || starEntry?.inFuQi
    || defaultJudgment;

  const socialJudgment = hexagramEntry?.categories?.['出行']
    || defaultJudgment;

  const actionGuide = hexagramEntry?.actionGuide || {
    dos: ['保持冷静观察局势', '做好手头能做的事', '静待时机成熟'],
    donts: ['盲目冲动做决定', '轻信他人承诺', '在信息不全时冒险'],
    luckyColors: ['金色', '白色'],
    luckyDirections: ['东', '南'],
  };

  const energyLevels = (combinedMatch?.levels as { career: number; wealth: number; emotion: number; social: number } | undefined) || {
    career: 60,
    wealth: 50,
    emotion: 55,
    social: 50,
  };

  return {
    generalJudgment,
    careerJudgment,
    wealthJudgment,
    emotionJudgment,
    socialJudgment,
    actionGuide,
    matchedPatterns,
    energyLevels,
  };
}
