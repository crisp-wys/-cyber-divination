'use client';

interface EnergyBarProps {
  label: string;
  value: number; // 0-100
  color?: string;
}

const colorMap: Record<string, string> = {
  default: 'bg-[#d4af37]',
  green: 'bg-[#4ade80]',
  red: 'bg-[#ef4444]',
  blue: 'bg-[#60a5fa]',
  orange: 'bg-[#fb923c]',
};

export default function EnergyBar({ label, value, color = 'default' }: EnergyBarProps) {
  const barColor = colorMap[color] || colorMap.default;
  const clampedValue = Math.max(0, Math.min(100, value));

  return (
    <div className="mb-3 last:mb-0">
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-sm text-[#a0a0a0]">{label}</span>
        <span className="text-sm text-[#d4af37] font-bold">{clampedValue}</span>
      </div>
      <div className="h-2 bg-[#2a2a2a] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-out ${barColor}`}
          style={{ width: `${clampedValue}%`, boxShadow: `0 0 8px rgba(212, 175, 55, 0.3)` }}
        />
      </div>
    </div>
  );
}
