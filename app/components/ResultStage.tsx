'use client';

import OverviewCard from './OverviewCard';
import DimensionAnalysis from './DimensionAnalysis';
import ActionGuide from './ActionGuide';
import SevenDayTimeline from './SevenDayTimeline';
import ChatInput from './ChatInput';
import type { DayAlmanacEntry } from '@/lib/types';

interface ResultData {
  fortuneLabel: string;
  fortuneLevel: string;
  energyLevels?: { career: number; wealth: number; emotion: number; social: number };
  career: string;
  wealth: string;
  emotion: string;
  social: string;
  dos: string[];
  donts: string[];
  luckyColors: string[];
  luckyDirections: string[];
}

interface ResultStageProps {
  data: Partial<ResultData>;
  almanac: DayAlmanacEntry[];
  isLoading: boolean;
  onFollowUp: (message: string) => void;
  isChatDisabled: boolean;
}

export default function ResultStage({
  data,
  almanac,
  isLoading,
  onFollowUp,
  isChatDisabled,
}: ResultStageProps) {
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* 模块一：全局概览 */}
      <OverviewCard
        fortuneLabel={data.fortuneLabel || '天机推演中...'}
        fortuneLevel={data.fortuneLevel || '中平'}
        energyLevels={data.energyLevels}
      />

      {/* 模块二：深度解析 */}
      <DimensionAnalysis
        career={data.career || ''}
        wealth={data.wealth || ''}
        emotion={data.emotion || ''}
        social={data.social || ''}
        isLoading={isLoading}
      />

      {/* 模块三：行动指南 */}
      <ActionGuide
        dos={data.dos || []}
        donts={data.donts || []}
        luckyColors={data.luckyColors || []}
        luckyDirections={data.luckyDirections || []}
        isLoading={isLoading}
      />

      {/* 模块四：七日时间线 */}
      <SevenDayTimeline almanac={almanac} isLoading={isLoading} />

      {/* 追问聊天 */}
      <div className="bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-5">
        <h3 className="text-sm font-bold text-[#d4af37] mb-3">继续追问</h3>
        <ChatInput
          onSend={onFollowUp}
          disabled={isChatDisabled}
          placeholder="对结果有疑问？继续问..."
        />
      </div>
    </div>
  );
}
