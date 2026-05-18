'use client';

interface ActionGuideProps {
  dos: string[];
  donts: string[];
  luckyColors: string[];
  luckyDirections: string[];
  isLoading?: boolean;
}

export default function ActionGuide({
  dos, donts, luckyColors, luckyDirections, isLoading,
}: ActionGuideProps) {
  return (
    <div className="bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-5 sm:p-6">
      <h2 className="text-lg font-bold text-[#d4af37] mb-1" style={{ fontFamily: 'var(--font-zcool)' }}>
        赛博行动指南
      </h2>
      <p className="text-xs text-[#666] mb-4">— 趋吉避凶 · 最佳实践 —</p>

      {isLoading ? (
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-[#2a2a2a] rounded w-2/3" />
          <div className="h-4 bg-[#2a2a2a] rounded w-1/2" />
          <div className="h-4 bg-[#2a2a2a] rounded w-3/4" />
        </div>
      ) : (
        <>
          {/* 宜 */}
          <div className="mb-4">
            <h3 className="text-[#4ade80] font-bold mb-2">宜</h3>
            <ul className="space-y-1.5">
              {dos.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[#c0c0c0]">
                  <span className="text-[#4ade80] mt-0.5 shrink-0">+</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 忌 */}
          <div className="mb-5">
            <h3 className="text-[#ef4444] font-bold mb-2">忌</h3>
            <ul className="space-y-1.5">
              {donts.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[#c0c0c0]">
                  <span className="text-[#ef4444] mt-0.5 shrink-0">-</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 幸运穿搭 + 方位 */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[#2a2a2a]">
            <div>
              <h3 className="text-[#d4af37] text-sm font-bold mb-2">幸运穿搭</h3>
              <div className="flex gap-1.5 flex-wrap">
                {luckyColors.map((color, i) => (
                  <span key={i} className="text-xs bg-[#2a2a2a] text-[#e0e0e0] px-2.5 py-1 rounded-full">
                    {color}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-[#d4af37] text-sm font-bold mb-2">转运方位</h3>
              <div className="flex gap-1.5 flex-wrap">
                {luckyDirections.map((dir, i) => (
                  <span key={i} className="text-xs bg-[#2a2a2a] text-[#e0e0e0] px-2.5 py-1 rounded-full">
                    {dir}方
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
