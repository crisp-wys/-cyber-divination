'use client';

import { useState, useCallback } from 'react';
import CoinAnimation from './CoinAnimation';
import HexagramDisplay from './HexagramDisplay';
import type { LineType, HexagramLine } from '@/lib/types';

interface CastingStageProps {
  cityName: string;
  onComplete: (lineTypes: LineType[]) => void;
}

const LINE_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

export default function CastingStage({ cityName, onComplete }: CastingStageProps) {
  const [currentLine, setCurrentLine] = useState(0); // 0=未开始, 1-6=第几次投掷
  const [lineResults, setLineResults] = useState<LineType[]>([]);
  const [coinResults, setCoinResults] = useState<Array<'head' | 'tail' | null>>([null, null, null]);
  const [isAnimating, setIsAnimating] = useState(false);

  const tossLine = useCallback(() => {
    if (isAnimating || currentLine >= 6) return;
    setIsAnimating(true);

    // 开始翻转
    setCoinResults([null, null, null]);

    // 模拟延迟后的结果
    setTimeout(() => {
      const random = Math.random();
      let type: LineType;
      if (random < 0.125) type = 'oldYang';      // 1/8
      else if (random < 0.5) type = 'youngYang';  // 3/8
      else if (random < 0.875) type = 'youngYin'; // 3/8
      else type = 'oldYin';                       // 1/8

      const heads = type.includes('Yang');
      setCoinResults([
        heads ? 'head' : 'tail',
        heads ? 'head' : 'tail',
        heads ? 'head' : 'tail',
      ]);

      const newResults = [...lineResults, type];
      setLineResults(newResults);
      setCurrentLine(prev => prev + 1);

      setTimeout(() => {
        setIsAnimating(false);
        if (newResults.length >= 6) {
          onComplete(newResults);
        }
      }, 600);
    }, 1400);
  }, [isAnimating, currentLine, lineResults, onComplete]);

  // 构建临时显示用 lines
  const displayLines: HexagramLine[] = lineResults.map((type, i) => ({
    position: i + 1,
    type,
    symbol: '',
    isChanging: type === 'oldYang' || type === 'oldYin',
    ganZhi: '',
    liuQin: '',
    liuShou: '',
    wuXing: '',
  }));
  // 补充未投掷的爻位
  while (displayLines.length < 6) {
    const pos = displayLines.length + 1;
    displayLines.push({ position: pos, type: 'youngYang', symbol: '', isChanging: false, ganZhi: '', liuQin: '', liuShou: '', wuXing: '' });
  }

  const revealed = displayLines.map((_, i) => i < lineResults.length);

  return (
    <div className="flex flex-col items-center">
      {/* 城市和时间信息 */}
      <div className="text-center mb-5">
        <p className="text-[#a0a0a0] text-sm">
          起卦地点：{cityName} | 时间：{new Date().toLocaleString('zh-CN')}
        </p>
      </div>

      {/* 铜钱展示区 */}
      <div className="flex gap-3 sm:gap-4 mb-6">
        {coinResults.map((result, i) => (
          <CoinAnimation key={`${currentLine}-${i}`} result={result} />
        ))}
      </div>

      {/* 当前爻位提示 */}
      <div className="text-center mb-4">
        {currentLine < 6 ? (
          <p className="text-[#d4af37] text-lg font-bold" style={{ fontFamily: 'var(--font-zcool)' }}>
            第 {LINE_NAMES[currentLine]} — 请摇卦
          </p>
        ) : (
          <p className="text-[#4ade80] text-lg font-bold" style={{ fontFamily: 'var(--font-zcool)' }}>
            六爻已备，八卦显象
          </p>
        )}
      </div>

      {/* 卦象展示 */}
      <div className="w-full max-w-md bg-[#1a1a1a] rounded-xl border border-[#2a2a2a] mb-6 overflow-hidden">
        <HexagramDisplay
          lines={displayLines}
          shiPosition={0}
          yingPosition={0}
          changingLines={[]}
          revealed={revealed}
        />
      </div>

      {/* 起卦按钮 */}
      {currentLine < 6 && (
        <button
          onClick={tossLine}
          disabled={isAnimating}
          className={`px-10 py-3 rounded-full text-lg font-bold transition-all duration-300 ${
            isAnimating
              ? 'bg-[#333] text-[#666] cursor-not-allowed'
              : 'bg-gradient-to-r from-[#d4af37] to-[#f0d060] text-[#111] hover:shadow-[0_0_30px_rgba(212,175,55,0.4)] active:scale-95'
          }`}
          style={{ fontFamily: 'var(--font-zcool)' }}
        >
          {isAnimating ? '天机运转中...' : `摇 ${LINE_NAMES[currentLine]}`}
        </button>
      )}

      {/* 已生成的爻象列表 */}
      {lineResults.length > 0 && (
        <div className="flex gap-2 mt-4 flex-wrap justify-center">
          {lineResults.map((type, i) => (
            <span
              key={i}
              className={`text-xs px-2 py-1 rounded ${
                type.includes('Yang')
                  ? 'bg-[#d4af37]/10 text-[#d4af37] border border-[#d4af37]/30'
                  : 'bg-[#888]/10 text-[#888] border border-[#888]/30'
              } ${type.startsWith('old') ? 'ring-1 ring-[#d4af37]/50' : ''}`}
            >
              {LINE_NAMES[i]}: {type === 'oldYang' ? '老阳○' : type === 'youngYang' ? '少阳' : type === 'oldYin' ? '老阴×' : '少阴'}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
