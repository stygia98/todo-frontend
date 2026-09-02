import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

import { Providers } from "@/components/providers/Providers";

// Pretendard는 Google Fonts에 없어 next/font/google로 불러올 수 없다.
// 가변 폰트 파일 하나(PretendardVariable.woff2)를 next/font/local로 로드한다(CLAUDE.md 8장).
const pretendard = localFont({
  src: "./fonts/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Todo List",
  description: "개인용 Todo List",
};

// Next.js 15에는 16의 전역 타입 `LayoutProps`가 없다. 명시적으로 선언한다.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
