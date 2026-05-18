import { Solar, Lunar } from 'lunar-typescript';
import nayinData from '@/data/nayin.json';
import { getGan } from './esotericTools';
import type { ZiweiChart, ZiweiPalace } from './types';

const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const PALACE_NAMES = [
  '命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母'
];

const MAJOR_STARS = [
  '紫微', '天机', '太阳', '武曲', '天同', '廉贞',
  '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军'
];

// 紫微星相对定位：其余13主星相对紫微的偏移
// 正值顺时针，负值逆时针
const STAR_OFFSETS_FROM_ZIWEI: Record<string, number> = {
  '紫微': 0, '天机': -1, '太阳': -3, '武曲': -4, '天同': -5, '廉贞': 4,
  '天府': 4, '太阴': 1, '贪狼': 2, '巨门': 3, '天相': 4, '天梁': 5, '七杀': 6, '破军': -6,
};

// 年干四化表
const YEAR_SIHUA: Record<string, { star: string; huaType: string }[]> = {
  '甲': [{ star: '廉贞', huaType: '化禄' }, { star: '破军', huaType: '化权' }, { star: '武曲', huaType: '化科' }, { star: '太阳', huaType: '化忌' }],
  '乙': [{ star: '天机', huaType: '化禄' }, { star: '天梁', huaType: '化权' }, { star: '紫微', huaType: '化科' }, { star: '太阴', huaType: '化忌' }],
  '丙': [{ star: '天同', huaType: '化禄' }, { star: '天机', huaType: '化权' }, { star: '文昌', huaType: '化科' }, { star: '廉贞', huaType: '化忌' }],
  '丁': [{ star: '太阴', huaType: '化禄' }, { star: '天同', huaType: '化权' }, { star: '天机', huaType: '化科' }, { star: '巨门', huaType: '化忌' }],
  '戊': [{ star: '贪狼', huaType: '化禄' }, { star: '太阴', huaType: '化权' }, { star: '右弼', huaType: '化科' }, { star: '天机', huaType: '化忌' }],
  '己': [{ star: '武曲', huaType: '化禄' }, { star: '贪狼', huaType: '化权' }, { star: '天梁', huaType: '化科' }, { star: '文曲', huaType: '化忌' }],
  '庚': [{ star: '太阳', huaType: '化禄' }, { star: '武曲', huaType: '化权' }, { star: '太阴', huaType: '化科' }, { star: '天同', huaType: '化忌' }],
  '辛': [{ star: '巨门', huaType: '化禄' }, { star: '太阳', huaType: '化权' }, { star: '文曲', huaType: '化科' }, { star: '文昌', huaType: '化忌' }],
  '壬': [{ star: '天梁', huaType: '化禄' }, { star: '紫微', huaType: '化权' }, { star: '左辅', huaType: '化科' }, { star: '武曲', huaType: '化忌' }],
  '癸': [{ star: '破军', huaType: '化禄' }, { star: '巨门', huaType: '化权' }, { star: '太阴', huaType: '化科' }, { star: '贪狼', huaType: '化忌' }],
};

// 命宫定位表：生月地支 + 生时地支 → 命宫地支
const MING_GONG_TABLE: Record<string, Record<string, string>> = {
  '子': { '子': '寅', '丑': '丑', '寅': '子', '卯': '亥', '辰': '戌', '巳': '酉', '午': '申', '未': '未', '申': '午', '酉': '巳', '戌': '辰', '亥': '卯' },
  '丑': { '子': '卯', '丑': '寅', '寅': '丑', '卯': '子', '辰': '亥', '巳': '戌', '午': '酉', '未': '申', '申': '未', '酉': '午', '戌': '巳', '亥': '辰' },
  '寅': { '子': '辰', '丑': '卯', '寅': '寅', '卯': '丑', '辰': '子', '巳': '亥', '午': '戌', '未': '酉', '申': '申', '酉': '未', '戌': '午', '亥': '巳' },
  '卯': { '子': '巳', '丑': '辰', '寅': '卯', '卯': '寅', '辰': '丑', '巳': '子', '午': '亥', '未': '戌', '申': '酉', '酉': '申', '戌': '未', '亥': '午' },
  '辰': { '子': '午', '丑': '巳', '寅': '辰', '卯': '卯', '辰': '寅', '巳': '丑', '午': '子', '未': '亥', '申': '戌', '酉': '酉', '戌': '申', '亥': '未' },
  '巳': { '子': '未', '丑': '午', '寅': '巳', '卯': '辰', '辰': '卯', '巳': '寅', '午': '丑', '未': '子', '申': '亥', '酉': '戌', '戌': '酉', '亥': '申' },
  '午': { '子': '申', '丑': '未', '寅': '午', '卯': '巳', '辰': '辰', '巳': '卯', '午': '寅', '未': '丑', '申': '子', '酉': '亥', '戌': '戌', '亥': '酉' },
  '未': { '子': '酉', '丑': '申', '寅': '未', '卯': '午', '辰': '巳', '巳': '辰', '午': '卯', '未': '寅', '申': '丑', '酉': '子', '戌': '亥', '亥': '戌' },
  '申': { '子': '戌', '丑': '酉', '寅': '申', '卯': '未', '辰': '午', '巳': '巳', '午': '辰', '未': '卯', '申': '寅', '酉': '丑', '戌': '子', '亥': '亥' },
  '酉': { '子': '亥', '丑': '戌', '寅': '酉', '卯': '申', '辰': '未', '巳': '午', '午': '巳', '未': '辰', '申': '卯', '酉': '寅', '戌': '丑', '亥': '子' },
  '戌': { '子': '子', '丑': '亥', '寅': '戌', '卯': '酉', '辰': '申', '巳': '未', '午': '午', '未': '巳', '申': '辰', '酉': '卯', '戌': '寅', '亥': '丑' },
  '亥': { '子': '丑', '丑': '子', '寅': '亥', '卯': '戌', '辰': '酉', '巳': '申', '午': '未', '未': '午', '申': '巳', '酉': '辰', '戌': '卯', '亥': '寅' },
};

// ===== 辅助函数 =====

/** 获取农历月的干支 */
function getLunarMonthGanZhi(date: Date): string {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  return lunar.getMonthInGanZhi();
}

/** 获取农历时辰的地支 */
function getShichenZhi(hour: number): string {
  const shichenIndex = Math.floor((hour + 1) / 2) % 12;
  return DI_ZHI[shichenIndex];
}

/** 获取纳音和五行局 */
function getNayinBureau(ganZhi: string): { nayin: string; bureau: number } {
  const data = nayinData as { pairs: Record<string, { nayin: string; bureau: number }> };
  return data.pairs[ganZhi] || { nayin: '', bureau: 4 };
}

/** 天干定位 */
function getGanForPalace(mingGongZhi: string, yearGan: string, palaceIndex: number): string {
  // 简化版：从命宫天干起，按五虎遁规律排布其他宫位天干
  const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const ganStartMap: Record<string, number> = {
    '甲': 0, '己': 0, '乙': 2, '庚': 2, '丙': 4, '辛': 4, '丁': 6, '壬': 6, '戊': 8, '癸': 8,
  };
  const mingZhiIndex = DI_ZHI.indexOf(mingGongZhi);
  const ganStart = ganStartMap[yearGan] || 0;
  const mingGanIndex = (ganStart + mingZhiIndex) % 10;
  return TIAN_GAN[(mingGanIndex + palaceIndex) % 10];
}

// ===== 公开API =====

/** 计算紫微斗数命盘 */
export function calculateZiweiChart(
  birthYear: number,
  birthMonth: number,
  birthDay: number,
  birthHour: number,
  gender: 'male' | 'female'
): ZiweiChart {
  const birthDate = new Date(birthYear, birthMonth - 1, birthDay, birthHour);
  const solar = Solar.fromDate(birthDate);
  const lunar = solar.getLunar();

  const lunarMonth = lunar.getMonth();
  const lunarDay = lunar.getDay();
  const yearGanZhi = lunar.getYearInGanZhi();
  const yearGan = getGan(yearGanZhi);

  // 1. 命宫定位
  const monthZhi = getZhiFromLunarMonth(birthDate);
  const hourZhi = getShichenZhi(birthHour);
  const mingGongZhi = MING_GONG_TABLE[monthZhi]?.[hourZhi] || '寅';

  // 2. 命宫天干
  const mingGongGan = getGanForPalace(mingGongZhi, yearGan, 0);

  // 3. 五行局（命宫干支 → 纳音）
  const mingGanZhi = mingGongGan + mingGongZhi;
  const { bureau } = getNayinBureau(mingGanZhi);

  // 4. 紫微星定位
  const ziweiPosition = calcZiweiPosition(bureau, lunarDay);

  // 5. 排十二宫
  const isYangYear = DI_ZHI.indexOf(getZhiFromGanZhi(yearGanZhi)) % 2 === 0;
  const mingGongZhiIndex = DI_ZHI.indexOf(mingGongZhi);
  const palaces: ZiweiPalace[] = [];

  for (let i = 0; i < 12; i++) {
    const zhiIndex = isYangYear
      ? (mingGongZhiIndex + i) % 12
      : (mingGongZhiIndex - i + 12) % 12;
    const zhi = DI_ZHI[zhiIndex];
    const gan = getGanForPalace(mingGongZhi, yearGan, i);

    // 计算本宫主星
    const palaceZiweiOffset = (zhiIndex - ziweiPosition + 12) % 12;
    const majorStars: string[] = [];

    for (const [starName, offset] of Object.entries(STAR_OFFSETS_FROM_ZIWEI)) {
      const starPos = (ziweiPosition + offset + 12) % 12;
      if (starPos === zhiIndex) {
        majorStars.push(starName);
      }
    }

    // 辅星
    const minorStars = getMinorStars(zhiIndex, yearGan, zhi);

    palaces.push({
      name: PALACE_NAMES[i],
      zhiBranch: zhi,
      ganStem: gan,
      majorStars,
      minorStars,
    });
  }

  // 6. 四化
  const siHua = YEAR_SIHUA[yearGan]?.map(s => ({
    star: s.star,
    huaType: s.huaType as '化禄' | '化权' | '化科' | '化忌',
  })) || [];

  const mingGong = palaces[0];

  return { mingGong, palaces, wuXingBureau: bureau, siHua };
}

/** 计算紫微星所在宫位（地支索引0-11） */
function calcZiweiPosition(bureau: number, lunarDay: number): number {
  // 紫微星定位算法
  // 局数 / 商和余数决定位置
  const quotient = Math.floor(lunarDay / bureau);
  const remainder = lunarDay % bureau;

  let position: number;
  if (remainder === 0) {
    position = quotient;
  } else {
    if (quotient % 2 === 0) {
      position = quotient + remainder;
    } else {
      position = quotient - remainder;
    }
  }

  // 从寅宫(2)开始起算
  // 简化为寅=2，顺时针排
  return ((position + 1) % 12 + 12) % 12;
}

/** 获取辅星 */
function getMinorStars(zhiIndex: number, yearGan: string, zhi: string): string[] {
  const stars: string[] = [];

  // 天魁天钺（年干）
  const tianKuiMap: Record<string, number> = {
    '甲': 1, '戊': 1, '庚': 1, '乙': 2, '己': 2, '辛': 2, '丙': 5, '丁': 5, '壬': 9, '癸': 9,
  };
  const tianYueMap: Record<string, number> = {
    '甲': 4, '戊': 4, '庚': 4, '乙': 5, '己': 5, '辛': 5, '丙': 8, '丁': 8, '壬': 0, '癸': 0,
  };

  if (tianKuiMap[yearGan] === zhiIndex) stars.push('天魁');
  if (tianYueMap[yearGan] === zhiIndex) stars.push('天钺');

  // 文昌文曲（年干简化版）
  const wenChangMap: Record<string, number> = {
    '甲': 10, '乙': 11, '丙': 3, '丁': 4, '戊': 5, '己': 6, '庚': 7, '辛': 8, '壬': 9, '癸': 0,
  };
  const wenQuMap: Record<string, number> = {
    '甲': 0, '乙': 1, '丙': 5, '丁': 6, '戊': 7, '己': 8, '庚': 9, '辛': 10, '壬': 11, '癸': 4,
  };

  if (wenChangMap[yearGan] === zhiIndex) stars.push('文昌');
  if (wenQuMap[yearGan] === zhiIndex) stars.push('文曲');

  // 禄存（年干）
  const luCunMap: Record<string, number> = {
    '甲': 2, '乙': 9, '丙': 6, '丁': 7, '戊': 6, '己': 7, '庚': 2, '辛': 9, '壬': 0, '癸': 0,
  };
  if (luCunMap[yearGan] === zhiIndex) {
    stars.push('禄存');
    // 擎羊（禄存前一位）
    // 陀罗（禄存后一位）- 简化处理，只在禄存宫标记
  }

  return stars;
}

/** 从农历月份获取月支 */
function getZhiFromLunarMonth(date: Date): string {
  // 简化：使用月份地支映射
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const monthGanZhi = lunar.getMonthInGanZhi();
  return monthGanZhi.charAt(1);
}

/** 获取年支 */
function getZhiFromGanZhi(ganZhi: string): string {
  return ganZhi.charAt(1);
}

/** 获取当日紫微流日四化 */
export function getDailySiHua(date: Date): { star: string; huaType: string }[] {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const dayGanZhi = lunar.getDayInGanZhi();
  const dayGan = getGan(dayGanZhi);

  // 流日四化（简化：用日干的天盘四化）
  return YEAR_SIHUA[dayGan]?.map(s => ({
    star: s.star,
    huaType: s.huaType as '化禄' | '化权' | '化科' | '化忌',
  })) || [];
}
