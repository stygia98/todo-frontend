import { ApiRequestError, NetworkError } from "@/lib/apiClient"

// UNAUTHORIZED는 코드는 하나지만 화면 문구가 맥락에 따라 갈린다(PRD.md 5.1).
// - 로그인 폼에서 발생 → 계정 존재 여부를 노출하지 않는 통합 문구
// - 그 외(만료된 토큰으로 보호된 화면 접근 등) → 문구 없이 /login으로 이동
export interface GetErrorMessageOptions {
  isLoginAttempt?: boolean
}

const FALLBACK_MESSAGE = "일시적인 오류가 발생했습니다. 다시 시도해 주세요."

/**
 * apiClient가 던진 에러를 PRD.md 5.1 「에러 문구 매핑」 표의 화면 문구로 변환한다.
 * 화면은 이 함수 하나만 거쳐야 한다 — 각 화면이 문구를 직접 쓰면 매핑 표가 사문화된다.
 */
export function getErrorMessage(
  error: unknown,
  options: GetErrorMessageOptions = {}
): string {
  if (error instanceof NetworkError) {
    return "연결에 실패했습니다."
  }

  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case "INVALID_INPUT":
        // 서버가 필드별 메시지를 message에 담아 보낸다. 해당 입력 아래 인라인 표시는 호출부 몫이다.
        return error.message
      case "UNAUTHORIZED":
        return options.isLoginAttempt
          ? "이메일 또는 비밀번호가 올바르지 않습니다."
          : ""
      case "EMAIL_DUPLICATED":
        return "이미 사용 중인 이메일입니다."
      case "TODO_NOT_FOUND":
        return "할 일을 찾을 수 없습니다."
      case "ATTACHMENT_NOT_FOUND":
      case "ATTACHMENT_ALREADY_UPLOADED":
      case "FILE_TOO_LARGE":
      case "UNSUPPORTED_FILE_TYPE":
        // 서버가 이미 화면에 바로 쓸 수 있는 한국어 메시지를 message에 담아 보낸다
        // (예: FILE_TOO_LARGE → "파일 크기가 너무 큽니다. (최대 5MB)", ErrorCode.java 참조).
        // 용량 제한 등 값이 바뀌어도 프론트 문구를 따로 갱신할 필요가 없다.
        return error.message
      case "INTERNAL_ERROR":
      default:
        return FALLBACK_MESSAGE
    }
  }

  return FALLBACK_MESSAGE
}
