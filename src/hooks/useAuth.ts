"use client"

// 인증 상태 관리 훅. Context 없이 React Query 캐시(authMeKey)를 그대로 전역 상태로 쓴다 —
// 캐시 자체가 이미 전역 공유 상태이므로 별도 Context Provider가 불필요하다.

import { useCallback, useEffect } from "react"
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

  const token = getStoredToken()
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
    // 판정 미완료 = 토큰은 유효한데 /auth/me 응답이 아직 없는 상태.
    // 토큰이 없거나 만료면 쿼리 자체가 비활성화되어 isPending이 항상 true이므로 tokenValid로 걸러낸다.
    isPending: tokenValid && isMeQueryPending,
    login,
    logout,
    isAuthenticated: tokenValid,
  }
}
