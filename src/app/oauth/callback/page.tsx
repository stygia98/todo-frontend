"use client"

// 구글 로그인 성공 후 백엔드가 ?token=xxx를 붙여 302로 보내는 착지 화면.
// (auth) 그룹이 아니라 oauth/ 최상위 폴더에 둔다(CLAUDE.md 2장 구조도 — (auth)와 (main) 밖의 별도 위치).
// useSearchParams를 쓰므로 Suspense 경계가 필수다(CLAUDE.md 9장).

import { Suspense, useEffect, useRef } from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { setStoredToken } from "@/lib/apiClient"
import { authMeKey } from "@/lib/queryKeys"
import { Skeleton } from "@/components/common/Skeleton"

function OAuthCallbackHandler() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  // replace(pathname) 이후 URL이 바뀌어 effect가 다시 실행될 수 있다.
  // 그때 token이 이미 사라진 상태라 /login으로 잘못 튕기지 않도록 한 번만 처리한다.
  const hasHandledRef = useRef(false)

  useEffect(() => {
    if (hasHandledRef.current) return
    hasHandledRef.current = true

    const token = searchParams.get("token")
    if (!token) {
      router.replace("/login")
      return
    }

    setStoredToken(token)
    void queryClient.invalidateQueries({ queryKey: authMeKey() })
    // 히스토리·공유 링크에 토큰이 남지 않도록, 이동 전에 현재 항목을 쿼리 없는 경로로 교체한다.
    router.replace(pathname, { scroll: false })
    router.push("/todos")
  }, [searchParams, router, pathname, queryClient])

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Skeleton count={1} />
    </div>
  )
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={<Skeleton count={1} />}>
      <OAuthCallbackHandler />
    </Suspense>
  )
}
