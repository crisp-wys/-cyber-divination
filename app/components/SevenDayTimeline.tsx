'use client';

import type { DayAlmanacEntry } from '@/lib/types';
import AlmanacTimelineItem from './AlmanacTimelineItem';

interface SevenDayTimelineProps {
  almanac: DayAlmanacEntry[];
  isLoading?: boolean;
}

export default function SevenDayTimeline({ almanac, isLoading }: SevenDayTimelineProps) {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-5 sm:p-6">
      <h2 className="text-lg font-bold text-[#d4af37] mb-1" style={{ fontFamily: 'var(--font-zcool)' }}>
        未来七日吉凶时间线
      </h2>
      <p className="text-xs text-[#666] mb-4">— 黄历择吉 · 把握时机 —</p>

      {isLoading ? (
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="flex gap-4">
              <div className="w-3 h-3 rounded-full bg-[#2a2a2a]" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-[#2a2a2a] rounded w-1/2" />
                <div className="h-3 bg-[#2a2a2a] rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : almanac.length > 0 ? (
        <div className="max-h-[500px] overflow-y-auto pr-1">
          {almanac.map((entry, i) => (
            <AlmanacTimelineItem
              key={entry.date}
              entry={entry}
              isToday={entry.date === today}
              index={i}
            />
          ))}
        </div>
      ) : (
        <p className="text-[#666] text-sm text-center py-8">黄历数据加载中...</p>
      )}
    </div>
  );
}
