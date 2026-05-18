'use client';

import type { DayAlmanacEntry } from '@/lib/types';

interface AlmanacTimelineItemProps {
  entry: DayAlmanacEntry;
  isToday: boolean;
  index: number;
}

export default function AlmanacTimelineItem({ entry, isToday, index }: AlmanacTimelineItemProps) {
  return (
    <div className={`flex gap-4 pb-5 relative ${isToday ? 'opacity-100' : 'opacity-70'}`}>
      {/* 时间线竖线 */}
      <div className="flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full z-10 ${
          isToday
            ? 'bg-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,0.6)]'
            : 'bg-[#444]'
        }`} />
        <div className="w-px flex-1 bg-[#2a2a2a] mt-1" />
      </div>

      {/* 内容 */}
      <div className={`flex-1 pb-2 ${isToday ? 'bg-[#d4af37]/5 border border-[#d4af37]/20 rounded-lg p-3 -ml-1' : ''}`}>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-sm text-[#a0a0a0]">{entry.date}</span>
          <span className="text-sm text-[#e0e0e0]">{entry.weekDay}</span>
          <span className="text-sm text-[#d4af37]">{entry.lunarDate}</span>
          {isToday && (
            <span className="text-xs bg-[#d4af37] text-[#111] px-2 py-0.5 rounded-full font-bold">今天</span>
          )}
        </div>

        <div className="text-sm text-[#d4af37] mb-1.5">
          {entry.ganZhi.year}年 {entry.ganZhi.month}月 {entry.ganZhi.day}日
          {entry.jianChu && entry.jianChu !== '—' && (
            <span className="ml-2 text-[#fb923c]">【{entry.jianChu}】</span>
          )}
          {entry.solarTerm && (
            <span className="ml-2 text-[#4ade80]">【{entry.solarTerm}】</span>
          )}
        </div>

        {entry.yi.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-1.5">
            <span className="text-xs text-[#4ade80] shrink-0">宜</span>
            {entry.yi.map((item, i) => (
              <span key={i} className="text-xs text-[#a0a0a0] bg-[#2a2a2a] px-2 py-0.5 rounded">
                {item}
              </span>
            ))}
          </div>
        )}

        {entry.ji.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <span className="text-xs text-[#ef4444] shrink-0">忌</span>
            {entry.ji.map((item, i) => (
              <span key={i} className="text-xs text-[#a0a0a0] bg-[#2a2a2a] px-2 py-0.5 rounded">
                {item}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
