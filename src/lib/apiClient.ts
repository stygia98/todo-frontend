import type { ApiResponse } from "@/types/api"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL
const TOKEN_STORAGE_KEY = "accessToken"

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
}

// 서버까지 도달하지 못한 경우(오프라인, DNS 실패, 서버 다운 등). error.code가 없으므로
// ApiRequestError와 별도 타입으로 구분해야 errorMessages.ts가 "연결에 실패했습니다."로 갈라낼 수 있다.
export class NetworkError extends Error {
  constructor() {
    super("네트워크 요청에 실패했습니다.")
    this.name = "NetworkError"
  }
}

// 서버가 { success: false, error } 로 응답한 경우. code로 PRD 5.1 매핑 표를 찾는다.
export class ApiRequestError extends Error {
  code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = "ApiRequestError"
    this.code = code
  }
}

/**
 * 백엔드 ApiResponse 봉투를 언래핑하는 fetch 래퍼.
 * - 토큰이 있으면 Authorization 헤더에 주입한다.
 * - success:true면 data만 반환한다.
 * - 401이면 토큰을 지운다(리다이렉트는 호출부의 몫 — 이 함수는 라우터에 접근하지 않는다).
 * - fetch 자체가 실패(네트워크 문제)하면 NetworkError를 던진다.
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(init?.headers)
  headers.set("Content-Type", "application/json")
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  } catch {
    throw new NetworkError()
  }

  let json: ApiResponse<T>
  try {
    json = await response.json()
  } catch {
    throw new ApiRequestError(
      "INTERNAL_ERROR",
      "일시적인 오류가 발생했습니다. 다시 시도해 주세요."
    )
  }

  if (!json.success) {
    if (response.status === 401) {
      clearStoredToken()
    }
    throw new ApiRequestError(
      json.error?.code ?? "INTERNAL_ERROR",
      json.error?.message ?? "일시적인 오류가 발생했습니다. 다시 시도해 주세요."
    )
  }

  return json.data as T
}
