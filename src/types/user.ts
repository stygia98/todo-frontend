// 백엔드 dto/UserResponse.java, dto/TokenResponse.java와 필드명을 1:1로 맞춘다.
// UserResponse에는 provider·createdAt·updatedAt이 없다 — 실제 record가 id/email/nickname 셋뿐이다.
export interface UserResponse {
  id: number
  email: string
  nickname: string
}

// 필드명은 accessToken이 아니라 token이다(record TokenResponse(String token)).
export interface TokenResponse {
  token: string
}
