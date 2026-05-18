import { Solar, Lunar } from 'lunar-typescript';
import cities from '@/data/cities.json';
import type { SolarTimeResult, PillarResult, XunKongResult, City } from './types';

// ===== 天干地支基础映射 =====

const TIAN_GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const DI_ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const SHI_CHEN_NAMES = ['子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时'];

// 天干五行
const GAN_WUXING: Record<string, string> = {
  '甲': '木', '乙': '木',
  '丙': '火', '丁': '火',
  '戊': '土', '己': '土',
  '庚': '金', '辛': '金',
  '壬': '水', '癸': '水',
};

// 地支五行
const ZHI_WUXING: Record<string, string> = {
  '子': '水', '丑': '土',
  '寅': '木', '卯': '木',
  '辰': '土', '巳': '火',
  '午': '火', '未': '土',
  '申': '金', '酉': '金',
  '戌': '土', '亥': '水',
};

// 五行相生
const WUXING_SHENG: Record<string, string> = {
  '木': '水', '火': '木', '土': '火', '金': '土', '水': '金',
};

// 五行相克
const WUXING_KE: Record<string, string> = {
  '木': '金', '火': '水', '土': '木', '金': '火', '水': '土',
};

// 地支藏干
const ZHI_CANG_GAN: Record<string, string[]> = {
  '子': ['癸'],
  '丑': ['己', '癸', '辛'],
  '寅': ['甲', '丙', '戊'],
  '卯': ['乙'],
  '辰': ['戊', '乙', '癸'],
  '巳': ['丙', '庚', '戊'],
  '午': ['丁', '己'],
  '未': ['己', '丁', '乙'],
  '申': ['庚', '壬', '戊'],
  '酉': ['辛'],
  '戌': ['戊', '辛', '丁'],
  '亥': ['壬', '甲'],
};

// 六亲：本宫五行对爻支五行 → 六亲
export function getLiuQin(palaceElement: string, lineZhi: string): string {
  const lineElement = ZHI_WUXING[lineZhi];
  if (lineElement === palaceElement) return '兄弟';
  if (WUXING_SHENG[lineElement] === palaceElement) return '子孙';
  if (WUXING_SHENG[palaceElement] === lineElement) return '父母';
  if (WUXING_KE[lineElement] === palaceElement) return '妻财';
  if (WUXING_KE[palaceElement] === lineElement) return '官鬼';
  return '兄弟';
}

// 生肖
const SHENG_XIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

// ===== 节气月建映射 =====
// 月柱以节气为界（非农历月份）
const JIE_QI_MONTH: Record<string, number> = {
  '立春': 1, '惊蛰': 2, '清明': 3, '立夏': 4,
  '芒种': 5, '小暑': 6, '立秋': 7, '白露': 8,
  '寒露': 9, '立冬': 10, '大雪': 11, '小寒': 12,
};

// 月建地支：寅月=1（立春始）
const MONTH_ZHI = ['', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'];

// 五虎遁（年上起月）：年天干 → 首月天干
const WU_HU_DUN: Record<string, string> = {
  '甲': '丙', '己': '丙',
  '乙': '庚', '庚': '戊',
  '丙': '壬', '辛': '庚',
  '丁': '壬', '壬': '壬',
  '戊': '甲', '癸': '甲',
};

// 五鼠遁（日上起时）：日天干 → 子时天干
const WU_SHU_DUN: Record<string, string> = {
  '甲': '甲', '己': '甲',
  '乙': '丙', '庚': '丙',
  '丙': '戊', '辛': '戊',
  '丁': '庚', '壬': '庚',
  '戊': '壬', '癸': '壬',
};

// ===== 公共函数 =====

/** 从数组提取天干地支 */
export function getGan(ganZhi: string): string {
  return ganZhi.charAt(0);
}

export function getZhi(ganZhi: string): string {
  return ganZhi.charAt(1);
}

export function getGanWuXing(gan: string): string {
  return GAN_WUXING[gan] || '';
}

export function getZhiWuXing(zhi: string): string {
  return ZHI_WUXING[zhi] || '';
}

export function getGanZhiWuXing(ganZhi: string): string {
  const zhi = getZhi(ganZhi);
  return ZHI_WUXING[zhi] || '';
}

/** 天干索引 */
export function ganIndex(gan: string): number {
  return TIAN_GAN.indexOf(gan);
}

/** 地支索引 */
export function zhiIndex(zhi: string): number {
  return DI_ZHI.indexOf(zhi);
}

// ===== 真太阳时 =====

export function findCity(cityName: string): City | undefined {
  return (cities as { cities: City[] }).cities.find(
    c => c.name === cityName || c.name.includes(cityName)
  );
}

export function getCitiesList(): City[] {
  return (cities as { cities: City[] }).cities;
}

/**
 * 计算真太阳时
 * 偏移 = (城市经度 - 120) * 4 分钟
 * 时辰 = floor((真太阳时 + 1) / 2) mod 12
 */
export function calcTrueSolarTime(date: Date, cityName?: string): SolarTimeResult {
  const city = cityName ? findCity(cityName) : undefined;
  const longitude = city?.longitude ?? 120;

  const timeOffset = (longitude - 120) * 4; // 分钟偏移
  const trueSolarMinutes = date.getHours() * 60 + date.getMinutes() + timeOffset;

  let trueSolarHour = trueSolarMinutes / 60;
  if (trueSolarHour < 0) trueSolarHour += 24;
  if (trueSolarHour >= 24) trueSolarHour -= 24;

  const shichenIndex = Math.floor((Math.floor(trueSolarHour) + 1) / 2) % 12;
  const shichen = SHI_CHEN_NAMES[shichenIndex];

  return { trueSolarHour, timeOffset, shichen };
}

// ===== 四柱计算 =====

/**
 * 年柱天干地支
 */
export function calcYearPillar(date: Date): string {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  return lunar.getYearInGanZhi();
}

/**
 * 节气月建
 * 不以农历月份为准，以节气为界确定月柱
 */
export function calcMonthPillar(date: Date): string {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();

  // 获取年份和月天干
  const yearGanZhi = lunar.getYearInGanZhi();
  const yearGan = getGan(yearGanZhi);

  // 获取当前节气来确定月数
  // 优先取当天节（如立春当天），否则取最近的上一节
  const currentJieQi = lunar.getCurrentJie();
  const prevJie = lunar.getPrevJie();
  let monthNum = 1;

  if (currentJieQi) {
    monthNum = JIE_QI_MONTH[currentJieQi.getName()] || 1;
  } else if (prevJie) {
    monthNum = JIE_QI_MONTH[prevJie.getName()] || 1;
  }

  // 年上起月（五虎遁）
  const monthGanStart = WU_HU_DUN[yearGan] || '甲';
  const startIndex = ganIndex(monthGanStart);
  const monthGan = TIAN_GAN[(startIndex + monthNum - 1) % 10];
  const monthZhi = MONTH_ZHI[monthNum];

  return monthGan + monthZhi;
}

/**
 * 日柱干支
 */
export function calcDayPillar(date: Date): string {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  return lunar.getDayInGanZhi();
}

/**
 * 时柱（五鼠遁）
 */
export function calcHourPillar(dayGanZhi: string, shichen: string): string {
  const dayGan = getGan(dayGanZhi);
  const zhiOnly = shichen.replace('时', '');
  const shichenIndex = DI_ZHI.indexOf(zhiOnly);

  const hourGanStart = WU_SHU_DUN[dayGan] || '甲';
  const startIndex = ganIndex(hourGanStart);
  const hourGan = TIAN_GAN[(startIndex + shichenIndex) % 10];

  return hourGan + zhiOnly;
}

/**
 * 完整四柱
 */
export function calcPillars(date: Date, cityName?: string): PillarResult {
  const solarTime = calcTrueSolarTime(date, cityName);
  const yearPillar = calcYearPillar(date);
  const monthPillar = calcMonthPillar(date);
  const dayPillar = calcDayPillar(date);
  const hourPillar = calcHourPillar(dayPillar, solarTime.shichen);

  return { yearPillar, monthPillar, dayPillar, hourPillar };
}

// ===== 旬空计算 =====

/**
 * 旬空：六十甲子分为六旬，每旬10天，缺少的2个地支即为旬空
 */
export function calcXunKong(dayGanZhi: string): XunKongResult {
  // 六十甲子表
  const jiaZi: string[] = [];
  for (let i = 0; i < 60; i++) {
    jiaZi.push(TIAN_GAN[i % 10] + DI_ZHI[i % 12]);
  }

  const dayIndex = jiaZi.indexOf(dayGanZhi);
  if (dayIndex === -1) return { xunKongDizhi: [] };

  // 所在旬的起始位置（甲日）
  const xunStart = dayIndex - (dayIndex % 10);

  // 本旬包含的地支
  const xunZhi = new Set<string>();
  for (let i = 0; i < 10; i++) {
    xunZhi.add(getZhi(jiaZi[(xunStart + i) % 60]));
  }

  // 缺少的2个地支 = 旬空
  const xunKongDizhi = DI_ZHI.filter(z => !xunZhi.has(z));

  return { xunKongDizhi };
}

/**
 * 获取地支的生肖
 */
export function getShengXiao(zhi: string): string {
  const index = DI_ZHI.indexOf(zhi);
  return index !== -1 ? SHENG_XIAO[index] : '';
}

/**
 * 获取时辰地支（不含'时'字）
 */
export function getShichenZhi(shichen: string): string {
  return shichen.replace('时', '');
}
