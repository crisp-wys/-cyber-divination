import { Solar, Lunar } from 'lunar-typescript';
import type { DayAlmanacEntry } from './types';

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

/**
 * 获取未来 N 天的黄历数据
 */
export function getFutureAlmanac(days: number = 7, startDate?: Date): DayAlmanacEntry[] {
  const start = startDate || new Date();
  const result: DayAlmanacEntry[] = [];

  for (let i = 0; i < days; i++) {
    const date = new Date(start);
    date.setDate(date.getDate() + i);

    try {
      const solar = Solar.fromDate(date);
      const lunar = solar.getLunar();

      const fullDate = formatDate(date);
      const lunarMonth = lunar.getMonth();
      const lunarDay = lunar.getDay();
      const lunarDateStr = `${lunarMonthChinese(lunarMonth)}月${lunarDayChinese(lunarDay)}`;

      const yi = lunar.getDayYi() || [];
      const ji = lunar.getDayJi() || [];
      const jianChu = lunar.getZhiXing() || '—';
      const jieQi = lunar.getJieQi() || '';
      const weekDay = WEEKDAYS[date.getDay()];

      result.push({
        date: fullDate,
        lunarDate: lunarDateStr,
        ganZhi: {
          year: lunar.getYearInGanZhi(),
          month: lunar.getMonthInGanZhi(),
          day: lunar.getDayInGanZhi(),
        },
        jianChu,
        yi: yi.slice(0, 5),   // 最多取5条
        ji: ji.slice(0, 5),
        solarTerm: jieQi,
        weekDay,
      });
    } catch {
      // 如果lunar-typescript对某个日期报错，生成兜底数据
      result.push({
        date: formatDate(date),
        lunarDate: '',
        ganZhi: { year: '', month: '', day: '' },
        jianChu: '',
        yi: [],
        ji: [],
        solarTerm: '',
        weekDay: WEEKDAYS[date.getDay()],
      });
    }
  }

  return result;
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function lunarMonthChinese(month: number): string {
  const map: Record<number, string> = {
    1: '正', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六',
    7: '七', 8: '八', 9: '九', 10: '十', 11: '冬', 12: '腊',
  };
  return map[month] || String(month);
}

function lunarDayChinese(day: number): string {
  const map: Record<number, string> = {
    1: '初一', 2: '初二', 3: '初三', 4: '初四', 5: '初五',
    6: '初六', 7: '初七', 8: '初八', 9: '初九', 10: '初十',
    11: '十一', 12: '十二', 13: '十三', 14: '十四', 15: '十五',
    16: '十六', 17: '十七', 18: '十八', 19: '十九', 20: '二十',
    21: '廿一', 22: '廿二', 23: '廿三', 24: '廿四', 25: '廿五',
    26: '廿六', 27: '廿七', 28: '廿八', 29: '廿九', 30: '三十',
  };
  return map[day] || String(day);
}
