import { Suspense } from 'react';
import DivinationClient from './DivinationClient';

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#111] flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2 border-[#d4af37] border-t-transparent animate-spin" />
            <p className="text-[#d4af37] text-lg" style={{ fontFamily: 'var(--font-zcool)' }}>
              天机加载中...
            </p>
          </div>
        </div>
      }
    >
      <DivinationClient />
    </Suspense>
  );
}
