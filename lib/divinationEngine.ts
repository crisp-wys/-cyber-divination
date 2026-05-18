import { calcTrueSolarTime, calcPillars, calcXunKong, findCity } from './esotericTools';
import { generateHexagram, computeTransformations } from './hexagram';
import { calculateZiweiChart } from './ziwei';
import { getFutureAlmanac } from './almanac';
import type {
  UserContext, DivinationResult, DivinationMethod, DivinationSummary,
  HexagramResult, HexagramTransformations, ZiweiChart,
} from './types';

/**
 * 执行占卜并返回完整结果
 * 这是 tool calling 的入口函数
 */
export function performDivination(
  method: DivinationMethod,
  userContext: UserContext
): DivinationResult {
  const now = userContext.birthDate ? new Date(userContext.birthDate) : new Date();
  const timestamp = new Date().toISOString();
  const cityName = userContext.cityName || '北京';

  // 基础历法计算
  const solarTime = calcTrueSolarTime(now, cityName);
  const pillars = calcPillars(now, cityName);
  const xunKong = calcXunKong(pillars.dayPillar);

  // 六爻
  let hexagram: HexagramResult | undefined;
  let hexagramTransformations: HexagramTransformations | undefined;

  if (method === 'iching' || method === 'combined') {
    hexagram = generateHexagram(pillars.dayPillar);
    hexagramTransformations = computeTransformations(hexagram);
  }

  // 紫微
  let ziweiChart: ZiweiChart | undefined;
  if ((method === 'ziwei' || method === 'combined') && userContext.birthDate) {
    const birthDate = new Date(userContext.birthDate);
    ziweiChart = calculateZiweiChart(
      birthDate.getFullYear(),
      birthDate.getMonth() + 1,
      birthDate.getDate(),
      userContext.birthHour || 12,
      userContext.gender
    );
  }

  // 黄历
  const almanac = getFutureAlmanac(7, now);

  // 生成摘要
  const summary = buildSummary(method, pillars, hexagram, hexagramTransformations, ziweiChart, xunKong);

  const city = findCity(cityName);
  if (city) {
    userContext.cityName = city.name;
  }

  return {
    method,
    timestamp,
    solarTime,
    pillars,
    xunKong,
    hexagram,
    hexagramTransformations,
    ziweiChart,
    almanac,
    summary,
    userContext,
  };
}

function buildSummary(
  method: DivinationMethod,
  pillars: { yearPillar: string; monthPillar: string; dayPillar: string; hourPillar: string },
  hexagram?: HexagramResult,
  transformations?: HexagramTransformations,
  ziweiChart?: ZiweiChart,
  xunKong?: { xunKongDizhi: string[] }
): DivinationSummary {
  const parts: string[] = [];

  // 日期信息
  parts.push(`${pillars.yearPillar}年 ${pillars.monthPillar}月 ${pillars.dayPillar}日 ${pillars.hourPillar}时`);

  // 旬空
  if (xunKong && xunKong.xunKongDizhi.length > 0) {
    parts.push(`旬空: ${xunKong.xunKongDizhi.join('、')}`);
  }

  // 六爻信息
  let hexagramInfo = '';
  if (hexagram) {
    hexagramInfo = `主卦: ${hexagram.originalName}（${hexagram.palaceName}宫，${hexagram.palaceElement}）`;
    if (hexagram.changingLines.length > 0) {
      hexagramInfo += ` → 变卦: ${hexagram.transformedName}`;
      hexagramInfo += `\n动爻: 第${hexagram.changingLines.map(l => l).join('、')}爻`;
      const shiLine = hexagram.lines.find(l => l.position === hexagram.shiPosition);
      if (shiLine) {
        hexagramInfo += `\n${shiLine.liuQin}持世（世爻第${hexagram.shiPosition}爻）`;
      }
    }

    if (transformations) {
      hexagramInfo += `\n互卦: ${transformations.huGua.name} | 错卦: ${transformations.cuoGua.name} | 综卦: ${transformations.zongGua.name}`;
    }

    // 纳甲简要
    const lineSummary = hexagram.lines.map(l =>
      `${l.position}爻(${l.ganZhi} ${l.liuQin} ${l.liuShou}${l.isChanging ? ' 动' : ''})`
    ).join('\n');
    hexagramInfo += `\n纳甲:\n${lineSummary}`;
  }

  // 紫微信息
  let keyStars = '';
  if (ziweiChart) {
    keyStars = `命宫: ${ziweiChart.mingGong.zhiBranch}宫 ${ziweiChart.mingGong.ganStem}${ziweiChart.mingGong.zhiBranch}`;
    if (ziweiChart.mingGong.majorStars.length > 0) {
      keyStars += ` [${ziweiChart.mingGong.majorStars.join('、')}]`;
    }
    if (ziweiChart.siHua.length > 0) {
      keyStars += `\n四化: ${ziweiChart.siHua.map(s => `${s.star}${s.huaType}`).join('、')}`;
    }
  }

  return {
    dateInfo: parts.join(' | '),
    hexagramInfo,
    keyStars,
    almanacSummary: '未来7天黄历数据已就绪',
  };
}

/**
 * 仅执行六爻起卦（tool calling 入口）
 */
export function castIching(cityName: string, questionCategory: string): DivinationResult {
  return performDivination('iching', {
    gender: 'male',
    cityName,
    questionCategory: questionCategory as UserContext['questionCategory'],
  });
}

/**
 * 仅执行紫微排盘（tool calling 入口）
 */
export function castZiwei(
  birthYear: number,
  birthMonth: number,
  birthDay: number,
  birthHour: number,
  gender: 'male' | 'female'
): DivinationResult {
  const birthDate = `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`;
  return performDivination('ziwei', {
    gender,
    birthDate,
    birthHour,
  });
}

/**
 * 仅获取黄历（tool calling 入口）
 */
export function castAlmanac(days: number = 7): DivinationResult {
  return performDivination('almanac', { gender: 'male' });
}
