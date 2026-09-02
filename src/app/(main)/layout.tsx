"use client"

// (main) 그룹 전체를 보호하는 클라이언트 레이아웃. middleware.ts를 쓰지 않으므로
// 라우트 보호는 이 레이아웃 하나가 전담한다(CLAUDE.md 9장).

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { Header } from "@/components/common/Header"
import { Skeleton } from "@/components/common/Skeleton"

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { user, isPending, isAuthenticated, logout } = useAuth()

  // 리다이렉트는 effect에서 한다 — 렌더 도중 다른 컴포넌트를 갱신하지 않는다.
  useEffect(() => {
    if (!isPending && !isAuthenticated) {
      router.replace("/login")
    }
  }, [isPending, isAuthenticated, router])

  // 판정 중에는 헤더도 그리지 않는다. 인증 여부가 아직 정해지지 않았기 때문이다.
  if (isPending) {
    return (
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <Skeleton />
      </div>
    )
  }

  // 미인증이면 이 프레임에 보호 콘텐츠를 절대 렌더하지 않는다. 리다이렉트는 위 effect가 처리한다.
  if (!isAuthenticated) {
    return null
  }

  return (
    <>
      <Header nickname={user?.nickname} onLogout={logout} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </>
  )
}
