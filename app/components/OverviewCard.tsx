'use client';

import FortuneIndicator from './FortuneIndicator';
import EnergyBar from './EnergyBar';

interface OverviewCardProps {
  fortuneLabel: string;
  fortuneLevel: string;
  energyLevels?: {
    career: number;
    wealth: number;
    emotion: number;
    social: number;
  };
}

export default function OverviewCard({ fortuneLabel, fortuneLevel, energyLevels }: OverviewCardProps) {
  const levels = energyLevels || { career: 60, wealth: 50, emotion: 55, social: 50 };

  return (
    <div className="bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-5 sm:p-6">
      <h2 className="text-lg font-bold text-[#d4af37] mb-1" style={{ fontFamily: 'var(--font-zcool)' }}>
        全局概览
      </h2>
      <p className="text-xs text-[#666] mb-4">— 卦象综览 · 吉凶立判 —</p>

      {/* 吉凶指标 */}
      <FortuneIndicator label={fortuneLabel} level={fortuneLevel} />

      {/* 四维能量条 */}
      <div className="mt-4 space-y-1">
        <EnergyBar label="事业" value={levels.career} color="default" />
        <EnergyBar label="财富" value={levels.wealth} color="green" />
        <EnergyBar label="情绪" value={levels.emotion} color="blue" />
        <EnergyBar label="人际" value={levels.social} color="orange" />
      </div>
    </div>
  );
}
