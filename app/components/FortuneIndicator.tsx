'use client';

interface FortuneIndicatorProps {
  label: string;    // e.g., "枯木逢春，蓄势待发"
  level: string;    // "大吉" | "小吉" | "中平" | "小凶" | "大凶"
}

const levelConfig: Record<string, { color: string; glow: string; ring: string }> = {
  '大吉': { color: 'text-[#4ade80]', glow: 'shadow-[0_0_30px_rgba(74,222,128,0.3)]', ring: 'border-[#4ade80]' },
  '小吉': { color: 'text-[#d4af37]', glow: 'shadow-[0_0_30px_rgba(212,175,55,0.3)]', ring: 'border-[#d4af37]' },
  '中平': { color: 'text-[#60a5fa]', glow: 'shadow-[0_0_30px_rgba(96,165,250,0.3)]', ring: 'border-[#60a5fa]' },
  '小凶': { color: 'text-[#fb923c]', glow: 'shadow-[0_0_30px_rgba(251,146,60,0.3)]', ring: 'border-[#fb923c]' },
  '大凶': { color: 'text-[#ef4444]', glow: 'shadow-[0_0_30px_rgba(239,68,68,0.3)]', ring: 'border-[#ef4444]' },
};

export default function FortuneIndicator({ label, level }: FortuneIndicatorProps) {
  const config = levelConfig[level] || levelConfig['中平'];

  return (
    <div className="flex flex-col items-center py-6">
      <div
        className={`w-24 h-24 rounded-full border-2 ${config.ring} flex items-center justify-center ${config.glow} mb-4 transition-all duration-700`}
      >
        <span className={`text-xl font-black ${config.color}`} style={{ fontFamily: 'var(--font-zcool)' }}>
          {level}
        </span>
      </div>
      <span className="text-[#e0e0e0] text-lg tracking-wider font-bold">{label}</span>
    </div>
  );
}
