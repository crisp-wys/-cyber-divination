'use client';

import { useEffect, useState } from 'react';

interface CoinAnimationProps {
  result: 'head' | 'tail' | null; // null = flipping, head=阳, tail=阴
  onComplete?: () => void;
}

export default function CoinAnimation({ result, onComplete }: CoinAnimationProps) {
  const [flipping, setFlipping] = useState(true);

  useEffect(() => {
    if (result !== null) {
      const timer = setTimeout(() => {
        setFlipping(false);
        onComplete?.();
      }, 1200);
      return () => clearTimeout(timer);
    } else {
      setFlipping(true);
    }
  }, [result, onComplete]);

  if (flipping) {
    return (
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-[#d4af37] via-[#f0d060] to-[#8b7320] animate-coin-flip flex items-center justify-center shadow-lg shadow-[#d4af37]/30">
        <span className="text-xs sm:text-sm font-black text-[#111]" style={{ fontFamily: 'var(--font-zcool)' }}>
          ?
        </span>
      </div>
    );
  }

  return (
    <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-lg transition-all duration-500 ${
      result === 'head'
        ? 'bg-gradient-to-br from-[#d4af37] via-[#f0d060] to-[#8b7320] shadow-[#d4af37]/40'
        : 'bg-gradient-to-br from-[#555] via-[#888] to-[#333] shadow-[#888]/20'
    }`}>
      <span className="text-base sm:text-lg font-black" style={{ fontFamily: 'var(--font-zcool)' }}>
        {result === 'head' ? '陽' : '陰'}
      </span>
    </div>
  );
}
