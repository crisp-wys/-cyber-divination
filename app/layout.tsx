import type { Metadata } from 'next';
import { Noto_Sans_SC, ZCOOL_KuaiLe } from 'next/font/google';
import './globals.css';

const notoSans = Noto_Sans_SC({
  weight: ['400', '700', '900'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-noto-sans-sc',
});

const zcool = ZCOOL_KuaiLe({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-zcool',
});

export const metadata: Metadata = {
  title: '赛博占卜智能体 | CyberDivination Agent',
  description: '底层算法硬核专业，前端输出通俗白话。六爻起卦 · 紫微斗数 · AI解盘。',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${notoSans.variable} ${zcool.variable}`}>
      <body style={{ fontFamily: notoSans.style.fontFamily }}>
        {children}
      </body>
    </html>
  );
}
