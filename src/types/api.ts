// 백엔드 공통 응답 봉투. CLAUDE.md 5장 — 예외 없이 모든 REST 응답이 이 포맷을 따른다.
export interface ApiError {
  code: string
  message: string
}

export interface ApiResponse<T> {
  success: boolean
  data: T | null
  error: ApiError | null
}

// 목록 API 응답. ApiResponse.data 안에 담겨 온다 — 최상위 응답이 아니다(CLAUDE.md 5장).
// 백엔드 dto/PageResponse.java의 필드명·순서와 1:1로 맞춘다.
export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}
