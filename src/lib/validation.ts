// CLAUDE.md 4장 「입력값 제약」을 코드로 옮긴다. 폼 라이브러리를 쓰지 않기로 확정했으므로
// (CLAUDE.md 3장) 검증 규칙이 화면마다 흩어지지 않도록 이 파일 하나에 모은다.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value: string): boolean {
  return value.length > 0 && value.length <= 255 && EMAIL_REGEX.test(value)
}

/**
 * 비밀번호는 "6자 이상"은 문자 수, "72바이트 이하"는 UTF-8 바이트 수로 판정한다.
 * BCrypt의 한계가 바이트 기준이라, 문자 수만 세면 한글 25자(=75바이트)가 통과해버린다.
 */
export function isValidPasswordLength(value: string): boolean {
  const byteLength = new TextEncoder().encode(value).length
  return value.length >= 6 && byteLength <= 72
}

export function isValidNickname(value: string): boolean {
  return value.length >= 1 && value.length <= 50
}

export function isValidTitle(value: string): boolean {
  return value.length >= 1 && value.length <= 200
}

export function isValidContent(value: string): boolean {
  return value.length <= 50000
}
