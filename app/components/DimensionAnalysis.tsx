'use client';

interface DimensionAnalysisProps {
  career: string;
  wealth: string;
  emotion: string;
  social: string;
  isLoading?: boolean;
}

function SkeletonBlock() {
  return (
    <div className="animate-pulse space-y-2">
      <div className="h-4 bg-[#2a2a2a] rounded w-1/3" />
      <div className="h-3 bg-[#2a2a2a] rounded w-full" />
      <div className="h-3 bg-[#2a2a2a] rounded w-4/5" />
      <div className="h-3 bg-[#2a2a2a] rounded w-3/5" />
    </div>
  );
}

function Section({ icon, title, content, isLoading }: {
  icon: string; title: string; content: string; isLoading?: boolean;
}) {
  return (
    <div className="bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] p-4 hover:border-[#d4af37]/30 transition-colors duration-300">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">{icon}</span>
        <h3 className="text-[#d4af37] font-bold">{title}</h3>
      </div>
      {isLoading ? (
        <SkeletonBlock />
      ) : (
        <p className="text-[#c0c0c0] text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
      )}
    </div>
  );
}

export default function DimensionAnalysis({
  career, wealth, emotion, social, isLoading,
}: DimensionAnalysisProps) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-[#d4af37]" style={{ fontFamily: 'var(--font-zcool)' }}>
        深度解析
      </h2>
      <p className="text-xs text-[#666] -mt-2 mb-1">— 多维透视 · 洞见本质 —</p>

      <Section icon="" title="职场运" content={career} isLoading={isLoading} />
      <Section icon="" title="财富运" content={wealth} isLoading={isLoading} />
      <Section icon="" title="情感社交" content={emotion || social} isLoading={isLoading} />
    </div>
  );
}
