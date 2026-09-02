"use client"

import { Toaster } from "sonner"

import { QueryProvider } from "@/components/providers/QueryProvider"

/**
 * 앱 전역 클라이언트 Provider를 모아두는 곳이다. 새 Provider가 필요해지면 여기에 추가한다.
 *
 * Toaster는 shadcn 레지스트리가 제공하는 sonner 래퍼를 쓰지 않는다 — 그 래퍼는
 * next-themes에 의존하는데, 이 프로젝트는 다크 모드 토글이 없어(CLAUDE.md 8장) next-themes로
 * 관리할 테마 상태 자체가 없다. sonner 자체의 theme="system" 옵션이 OS 설정을 그대로
 * 따라가므로, 이 옵션만으로 CLAUDE.md 3장이 확정한 스택을 벗어나지 않고 충분하다.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      {children}
      <Toaster theme="system" />
    </QueryProvider>
  )
}
