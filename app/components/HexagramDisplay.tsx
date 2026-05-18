'use client';

import type { HexagramLine } from '@/lib/types';

interface HexagramDisplayProps {
  lines: HexagramLine[];
  shiPosition: number;
  yingPosition: number;
  changingLines: number[];
  revealed?: boolean[];
}

export default function HexagramDisplay({
  lines,
  shiPosition,
  yingPosition,
  changingLines,
  revealed = [true, true, true, true, true, true],
}: HexagramDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-1.5 sm:gap-2 py-4">
      {[...lines].reverse().map((line, displayIndex) => {
        const position = line.position;
        const isRevealed = revealed[position - 1];
        const isShi = position === shiPosition;
        const isYing = position === yingPosition;
        const isChanging = line.isChanging;

        return (
          <div
            key={position}
            className={`flex items-center gap-3 ${isRevealed ? 'animate-line-appear' : 'opacity-0'}`}
            style={{ animationDelay: `${(5 - displayIndex) * 150}ms` }}
          >
            {/* 爻位标签 */}
            <div className="w-8 text-right">
              <span className="text-xs text-[#666]">
                {position === 6 ? '上' : position === 1 ? '初' : position}
              </span>
            </div>

            {/* 卦线 */}
            <div className="relative flex items-center gap-2 min-w-[120px] sm:min-w-[200px] justify-center">
              {line.type.includes('Yang') ? (
                <div className={`h-2 rounded-sm transition-all duration-300 ${
                  isChanging
                    ? 'bg-gradient-to-r from-[#d4af37] to-[#f0d060] shadow-[0_0_10px_rgba(212,175,55,0.5)]'
                    : 'bg-[#e0e0e0]'
                }`}
                style={{ width: '80%' }}
                />
              ) : (
                <div className="flex gap-3 justify-center" style={{ width: '80%' }}>
                  <div className={`flex-1 h-2 rounded-sm transition-all duration-300 ${
                    isChanging
                      ? 'bg-gradient-to-r from-[#d4af37] to-[#f0d060] shadow-[0_0_10px_rgba(212,175,55,0.5)]'
                      : 'bg-[#e0e0e0]'
                  }`} />
                  <div className="w-4" />
                  <div className={`flex-1 h-2 rounded-sm transition-all duration-300 ${
                    isChanging
                      ? 'bg-gradient-to-r from-[#d4af37] to-[#f0d060] shadow-[0_0_10px_rgba(212,175,55,0.5)]'
                      : 'bg-[#e0e0e0]'
                  }`} />
                </div>
              )}
            </div>

            {/* 世应 + 动爻标记 */}
            <div className="w-14 flex items-center gap-1 text-xs">
              {isShi && (
                <span className="text-[#4ade80] font-bold bg-[#4ade80]/10 px-1.5 py-0.5 rounded">世</span>
              )}
              {isYing && (
                <span className="text-[#60a5fa] font-bold bg-[#60a5fa]/10 px-1.5 py-0.5 rounded">应</span>
              )}
              {isChanging && (
                <span className="text-[#d4af37]">动</span>
              )}
            </div>
          </div>
        );
      })}

      {/* 卦名标识 */}
      <div className="flex gap-4 mt-3 text-xs text-[#666]">
        <span>世爻：第{shiPosition}爻</span>
        <span>应爻：第{yingPosition}爻</span>
        {changingLines.length > 0 && (
          <span>动爻：{changingLines.map(l => `第${l}爻`).join('、')}</span>
        )}
      </div>
    </div>
  );
}
