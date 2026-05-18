import baguaData from '@/data/bagua.json';
import { getGan, getZhi, ganIndex, getZhiWuXing, getLiuQin, zhiIndex } from './esotericTools';
import type { HexagramLine, HexagramResult, HexagramTransformations, LineType } from './types';

const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const LIU_SHOU = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];

// 八宫卦数据
interface PalaceHexagram {
  index: number;
  name: string;
  shiPosition: number;
  upperTrigram: string;
  lowerTrigram: string;
  binaryIndex: number;
}

interface BaguaData {
  palaces: Record<string, {
    element: string;
    hexagrams: PalaceHexagram[];
  }>;
  trigrams: Record<string, {
    index: number;
    binary: string;
    element: string;
    nature: string;
  }>;
}

const BAGUA = baguaData as unknown as BaguaData;

// ===== 纳甲数据 =====
// 每卦的六爻纳支（内卦爻位1-3, 外卦爻位4-6）
interface NajiaRule {
  innerGan: string;
  outerGan: string;
  innerZhi: string[];  // [初爻, 二爻, 三爻]
  outerZhi: string[];  // [四爻, 五爻, 上爻]
}

const NAJIA_RULES: Record<string, NajiaRule> = {
  '乾': { innerGan: '甲', outerGan: '壬', innerZhi: ['子', '寅', '辰'], outerZhi: ['午', '申', '戌'] },
  '坤': { innerGan: '乙', outerGan: '癸', innerZhi: ['未', '巳', '卯'], outerZhi: ['丑', '亥', '酉'] },
  '震': { innerGan: '庚', outerGan: '庚', innerZhi: ['子', '寅', '辰'], outerZhi: ['午', '申', '戌'] },
  '巽': { innerGan: '辛', outerGan: '辛', innerZhi: ['丑', '亥', '酉'], outerZhi: ['未', '巳', '卯'] },
  '坎': { innerGan: '戊', outerGan: '戊', innerZhi: ['寅', '辰', '午'], outerZhi: ['申', '戌', '子'] },
  '离': { innerGan: '己', outerGan: '己', innerZhi: ['卯', '丑', '亥'], outerZhi: ['酉', '未', '巳'] },
  '艮': { innerGan: '丙', outerGan: '丙', innerZhi: ['辰', '午', '申'], outerZhi: ['戌', '子', '寅'] },
  '兑': { innerGan: '丁', outerGan: '丁', innerZhi: ['巳', '卯', '丑'], outerZhi: ['亥', '酉', '未'] },
};

// ===== 六兽起始表：日干 → 初爻六兽 =====
const LIU_SHOU_START: Record<string, string> = {
  '甲': '青龙', '乙': '青龙',
  '丙': '朱雀', '丁': '朱雀',
  '戊': '勾陈',
  '己': '螣蛇',
  '庚': '白虎', '辛': '白虎',
  '壬': '玄武', '癸': '玄武',
};

// ===== 64卦序列表（用于通过序号查名称）=====
const ALL_HEXAGRAMS: Record<number, { name: string; palace: string }> = {};
for (const [palaceName, palaceData] of Object.entries(BAGUA.palaces)) {
  for (const hex of palaceData.hexagrams) {
    ALL_HEXAGRAMS[hex.binaryIndex] = { name: hex.name, palace: palaceName };
  }
}

// ===== 核心函数 =====

/** 模拟三枚铜钱投掷 */
export function tossCoins(): LineType {
  // 三个随机值，0=阴面, 1=阳面
  const coins = [
    Math.floor(Math.random() * 2),
    Math.floor(Math.random() * 2),
    Math.floor(Math.random() * 2),
  ];
  const sum = coins[0] + coins[1] + coins[2];

  // 3阳=老阳(变爻), 2阳=少阴, 1阳=少阳, 0阳=老阴(变爻)
  if (sum === 3) return 'oldYang';
  if (sum === 2) return 'youngYang';
  if (sum === 1) return 'youngYin';
  return 'oldYin';
}

/** 获取爻象符号 */
export function getLineSymbol(type: LineType): string {
  switch (type) {
    case 'oldYang': return '⚊○';
    case 'youngYang': return '⚊';
    case 'oldYin': return '⚋×';
    case 'youngYin': return '⚋';
  }
}

/** 从六爻构建卦序号 */
function buildHexagramIndex(lines: { type: LineType }[]): number {
  // 第1爻在最低位(LSB)
  const lowerTrigramBits = (lines[0].type.includes('Yang') ? 1 : 0)
    | ((lines[1].type.includes('Yang') ? 1 : 0) << 1)
    | ((lines[2].type.includes('Yang') ? 1 : 0) << 2);

  const upperTrigramBits = (lines[3].type.includes('Yang') ? 1 : 0)
    | ((lines[4].type.includes('Yang') ? 1 : 0) << 1)
    | ((lines[5].type.includes('Yang') ? 1 : 0) << 2);

  // 上卦在高位
  return upperTrigramBits * 8 + lowerTrigramBits + 1;
}

/** 根据卦序号获取六爻 */
function getHexagramLines(index: number): boolean[] {
  const idx = index - 1;
  const lines: boolean[] = [];
  for (let i = 0; i < 6; i++) {
    lines.push(((idx >> i) & 1) === 1);
  }
  return lines;
}

/** 查找卦所在的宫和宫位 */
function findPalaceInfo(hexIndex: number): {
  palaceName: string;
  palaceElement: string;
  shiPosition: number;
  yingPosition: number;
  positionInPalace: number; // 0=首卦, 1=一世卦, ..., 6=游魂, 7=归魂
} {
  for (const [palaceName, palaceData] of Object.entries(BAGUA.palaces)) {
    const pos = palaceData.hexagrams.findIndex(h => h.binaryIndex === hexIndex);
    if (pos !== -1) {
      const shiPos = palaceData.hexagrams[pos].shiPosition;
      const yingPos = shiPos <= 3 ? shiPos + 3 : shiPos - 3;
      return {
        palaceName,
        palaceElement: palaceData.element,
        shiPosition: shiPos,
        yingPosition: yingPos,
        positionInPalace: pos,
      };
    }
  }
  // 兜底
  return { palaceName: '乾', palaceElement: '金', shiPosition: 6, yingPosition: 3, positionInPalace: 0 };
}

/** 获取一个卦的上下卦名称 */
function getTrigrams(hexIndex: number): { lower: string; upper: string } {
  const idx = hexIndex - 1;
  const lowerBits = (idx & 0b111).toString(2).padStart(3, '0');
  const upperBits = ((idx >> 3) & 0b111).toString(2).padStart(3, '0');

  let lower = '坤', upper = '坤';
  for (const [name, data] of Object.entries(BAGUA.trigrams)) {
    if (data.binary === lowerBits) lower = name;
    if (data.binary === upperBits) upper = name;
  }
  return { lower, upper };
}

/** 纳甲装卦：为六爻装配干支 */
function applyNaJia(
  lines: { type: LineType; position: number }[],
  hexIndex: number,
  palaceName: string,
  dayGanZhi: string
): HexagramLine[] {
  const { lower, upper } = getTrigrams(hexIndex);
  const innerRule = NAJIA_RULES[lower] || NAJIA_RULES['乾'];
  const outerRule = NAJIA_RULES[upper] || NAJIA_RULES['乾'];
  const palaceInfo = findPalaceInfo(hexIndex);

  // 六兽起始
  const dayGan = getGan(dayGanZhi);
  const startBeast = LIU_SHOU_START[dayGan] || '青龙';
  const startBeastIndex = LIU_SHOU.indexOf(startBeast);

  const result: HexagramLine[] = [];

  for (const line of lines) {
    const pos = line.position;
    const isInner = pos <= 3;
    const rule = isInner ? innerRule : outerRule;
    const zhiIndex = isInner ? pos - 1 : pos - 4;
    const zhi = isInner ? rule.innerZhi[zhiIndex] : rule.outerZhi[zhiIndex];
    const gan = isInner ? rule.innerGan : rule.outerGan;
    const ganZhi = gan + zhi;

    const liuQin = getLiuQin(palaceInfo.palaceElement, zhi);
    const liuShouIndex = (startBeastIndex + pos - 1) % 6;
    const liuShou = LIU_SHOU[liuShouIndex];

    result.push({
      position: pos,
      type: line.type,
      symbol: getLineSymbol(line.type),
      isChanging: line.type === 'oldYang' || line.type === 'oldYin',
      ganZhi,
      liuQin,
      liuShou,
      wuXing: getZhiWuXing(zhi),
    });
  }

  return result;
}

// ===== 公开API =====

/** 生成六爻起卦结果 */
export function generateHexagram(dayGanZhi: string): HexagramResult {
  // 6次投掷（从初爻到上爻）
  const tossResults: { type: LineType; position: number }[] = [];
  for (let i = 0; i < 6; i++) {
    tossResults.push({ type: tossCoins(), position: i + 1 });
  }

  // 主卦
  const originalIndex = buildHexagramIndex(tossResults);

  // 变卦：将变爻翻转
  const transformedTossResults = tossResults.map(t => {
    if (t.type === 'oldYang') return { ...t, type: 'youngYin' as LineType };
    if (t.type === 'oldYin') return { ...t, type: 'youngYang' as LineType };
    return { ...t };
  });
  const transformedIndex = buildHexagramIndex(transformedTossResults);

  // 八宫信息
  const palaceInfo = findPalaceInfo(originalIndex);

  // 动爻
  const changingLines = tossResults
    .filter(t => t.type === 'oldYang' || t.type === 'oldYin')
    .map(t => t.position);

  // 世应
  const shiPosition = palaceInfo.shiPosition;
  const yingPosition = palaceInfo.yingPosition;

  // 纳甲装卦
  const lines = applyNaJia(tossResults, originalIndex, palaceInfo.palaceName, dayGanZhi);

  return {
    originalIndex,
    originalName: ALL_HEXAGRAMS[originalIndex]?.name || `第${originalIndex}卦`,
    transformedIndex,
    transformedName: ALL_HEXAGRAMS[transformedIndex]?.name || `第${transformedIndex}卦`,
    lines,
    changingLines,
    shiPosition,
    yingPosition,
    palaceName: palaceInfo.palaceName,
    palaceElement: palaceInfo.palaceElement,
  };
}

/** 根据已有六爻直接生成卦（不涉及随机） */
export function buildHexagramFromLines(
  lineTypes: LineType[],
  dayGanZhi: string
): HexagramResult {
  const tossResults = lineTypes.map((type, i) => ({ type, position: i + 1 }));
  const originalIndex = buildHexagramIndex(tossResults);

  const transformedTossResults = tossResults.map(t => {
    if (t.type === 'oldYang') return { ...t, type: 'youngYin' as LineType };
    if (t.type === 'oldYin') return { ...t, type: 'youngYang' as LineType };
    return { ...t };
  });
  const transformedIndex = buildHexagramIndex(transformedTossResults);

  const palaceInfo = findPalaceInfo(originalIndex);
  const changingLines = tossResults
    .filter(t => t.type === 'oldYang' || t.type === 'oldYin')
    .map(t => t.position);

  const lines = applyNaJia(tossResults, originalIndex, palaceInfo.palaceName, dayGanZhi);

  return {
    originalIndex,
    originalName: ALL_HEXAGRAMS[originalIndex]?.name || `第${originalIndex}卦`,
    transformedIndex,
    transformedName: ALL_HEXAGRAMS[transformedIndex]?.name || `第${transformedIndex}卦`,
    lines,
    changingLines,
    shiPosition: palaceInfo.shiPosition,
    yingPosition: palaceInfo.yingPosition,
    palaceName: palaceInfo.palaceName,
    palaceElement: palaceInfo.palaceElement,
  };
}

/** 计算互卦/错卦/综卦 */
export function computeTransformations(
  hexResult: HexagramResult
): HexagramTransformations {
  const originalLines = hexResult.lines.map(l => l.type);

  // 互卦：取2,3,4爻为下卦；取3,4,5爻为上卦
  const huLines: LineType[] = [
    originalLines[1], // 位置2
    originalLines[2], // 位置3
    originalLines[3], // 位置4
    originalLines[2], // 位置3
    originalLines[3], // 位置4
    originalLines[4], // 位置5
  ];
  const huIndex = buildHexagramIndex(huLines.map((t, i) => ({ type: t, position: i + 1 })));

  // 错卦：六爻阴阳全变
  const cuoLines = originalLines.map(t => {
    if (t === 'youngYang') return 'youngYin' as LineType;
    if (t === 'youngYin') return 'youngYang' as LineType;
    if (t === 'oldYang') return 'oldYin' as LineType;
    return 'oldYang' as LineType;
  });
  const cuoIndex = buildHexagramIndex(cuoLines.map((t, i) => ({ type: t, position: i + 1 })));

  // 综卦：卦象180°翻转（爻序反转）
  const zongLines = [...originalLines].reverse();
  const zongIndex = buildHexagramIndex(zongLines.map((t, i) => ({ type: t, position: i + 1 })));

  return {
    huGua: { index: huIndex, name: ALL_HEXAGRAMS[huIndex]?.name || `第${huIndex}卦`, lines: [] },
    cuoGua: { index: cuoIndex, name: ALL_HEXAGRAMS[cuoIndex]?.name || `第${cuoIndex}卦`, lines: [] },
    zongGua: { index: zongIndex, name: ALL_HEXAGRAMS[zongIndex]?.name || `第${zongIndex}卦`, lines: [] },
  };
}

/** 获取六爻线型中文名 */
export function getLineTypeName(type: LineType): string {
  switch (type) {
    case 'oldYang': return '老阳 ○';
    case 'youngYang': return '少阳';
    case 'oldYin': return '老阴 ×';
    case 'youngYin': return '少阴';
  }
}

/** 获取六亲中文名 */
export function getLiuQinName(liuQin: string): string {
  return liuQin;
}

/** 获取六兽顺序 */
export function getLiuShouOrder(): string[] {
  return [...LIU_SHOU];
}

/** 通过序号获取卦名 */
export function getHexagramName(index: number): string {
  return ALL_HEXAGRAMS[index]?.name || `第${index}卦`;
}

/** 获取世应标签 */
export function getShiYingLabel(position: number, shiPos: number, yingPos: number): string {
  if (position === shiPos) return '世';
  if (position === yingPos) return '应';
  return '';
}
