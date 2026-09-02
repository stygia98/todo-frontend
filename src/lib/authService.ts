// 인증 관련 API 호출. 백엔드 AuthController와 1:1로 맞춘다.
// POST /api/v1/auth/signup, POST /api/v1/auth/login (AuthController.java 기준)

import { apiFetch } from "./apiClient"
import type { TokenResponse } from "@/types/user"

interface LoginCredentials {
  email: string
  password: string
}

interface SignupCredentials {
  email: string
  password: string
  nickname: string
}

export function login(credentials: LoginCredentials): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  })
}

export function signup(credentials: SignupCredentials): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/api/v1/auth/signup", {
    method: "POST",
    body: JSON.stringify(credentials),
  })
}
