"use client"

// 인증 상태 관리 훅. Context 없이 React Query 캐시(authMeKey)를 그대로 전역 상태로 쓴다 —
// 캐시 자체가 이미 전역 공유 상태이므로 별도 Context Provider가 불필요하다.

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { apiFetch, getStoredToken, setStoredToken, clearStoredToken } from "@/lib/apiClient"
import { authMeKey } from "@/lib/queryKeys"
import * as authService from "@/lib/authService"
import type { UserResponse } from "@/types/user"

interface LoginCredentials {
  email: string
  password: string
}

// 서명 검증은 서버가 한다. 프론트는 만료 시각만 읽는다 (CLAUDE.md 9장, shrimp-rules.md 7.7).
function isExpired(token: string): boolean {
  try {
    const { exp } = JSON.parse(atob(token.split(".")[1]))
    return typeof exp !== "number" || exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function useAuth() {
  const router = useRouter()
  const queryClient = useQueryClient()

  // localStorage는 브라우저 전용이라 서버 렌더는 항상 "토큰 없음"이다. 마운트 전(첫 클라이언트
  // 렌더는 서버 출력과 같아야 하이드레이션이 깨지지 않는다) 판정을 hasMounted=false로 강제해
  // 두 렌더가 항상 같은 결과(토큰 없음)를 내도록 만든다. 실제 토큰은 마운트 이후에만 읽는다.
  const [hasMounted, setHasMounted] = useState(false)
  useEffect(() => setHasMounted(true), [])

  const token = hasMounted ? getStoredToken() : null
  const tokenValid = !!token && !isExpired(token)

  // 렌더 중이 아니라 effect에서 폐기한다 — 렌더 단계 부수효과를 피한다.
  useEffect(() => {
    if (token && !tokenValid) {
      clearStoredToken()
    }
  }, [token, tokenValid])

  const { data: user, isPending: isMeQueryPending } = useQuery({
    queryKey: authMeKey(),
    queryFn: () => apiFetch<UserResponse>("/api/v1/auth/me"),
    enabled: tokenValid,
  })

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const res = await authService.login(credentials)
      setStoredToken(res.token)
      await queryClient.invalidateQueries({ queryKey: authMeKey() })
    },
    [queryClient]
  )

  const logout = useCallback(() => {
    clearStoredToken()
    queryClient.clear()
    router.push("/login")
  }, [queryClient, router])

  return {
    user,
    // 마운트 전에는 무조건 pending으로 취급한다 — 서버와 클라이언트의 첫 렌더가 같은 결과를
    // 내야 하이드레이션이 깨지지 않는다(위 hasMounted 주석 참조). 이 덕분에 MainLayout의
    // 리다이렉트 effect도 마운트 전의 "미인증" 임시값을 근거로 잘못 실행되지 않는다.
    // 마운트 후에는 토큰은 유효한데 /auth/me 응답이 아직 없는 상태만 pending이다.
    isPending: !hasMounted || (tokenValid && isMeQueryPending),
    login,
    logout,
    isAuthenticated: hasMounted && tokenValid,
  }
}
