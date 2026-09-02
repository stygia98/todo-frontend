"use client"

import { useState } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

/**
 * QueryClient를 모듈 스코프가 아니라 컴포넌트 상태로 만든다.
 * 모듈 스코프에 두면 여러 요청(서버 컴포넌트 렌더)이 같은 인스턴스를 공유해
 * 캐시가 사용자 간에 섞일 위험이 있다.
 */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
