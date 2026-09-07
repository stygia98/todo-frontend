// 첨부 이미지 관련 API 호출. 백엔드 AttachmentController와 1:1로 맞춘다.
// POST /presign, POST /{id}/complete, GET /{id}/url, DELETE /{id} — AttachmentController.java 기준.

import { apiFetch, getStoredToken, NetworkError } from "./apiClient"
import type { ApiResponse } from "@/types/api"
import type {
  AttachmentPresignRequest,
  AttachmentPresignResponse,
  AttachmentViewResponse,
} from "@/types/attachment"

export function presignAttachment(file: File): Promise<AttachmentPresignResponse> {
  const body: AttachmentPresignRequest = {
    filename: file.name,
    contentType: file.type,
    fileSize: file.size,
  }
  return apiFetch<AttachmentPresignResponse>("/api/v1/attachments/presign", {
    method: "POST",
    body: JSON.stringify(body),
  })
}

/**
 * presign이 내려준 uploadUrl(LocalStorageService가 이미 완전한 절대 URL로 만들어 준다)에
 * 파일 원본을 raw PUT으로 올린다. apiFetch를 쓰지 않는 이유는 apiFetch가 항상
 * Content-Type: application/json을 강제하고 response.json()을 호출하기 때문이다 —
 * 그대로 재사용하면 바이너리 PUT의 Content-Type이 뒤집어써져 매직바이트 검증과
 * (Phase 14 S3 전환 시) 서명 검증이 깨진다.
 *
 * contentType은 file.type이 아니라 presign 응답값을 그대로 써야 한다 — 서버가 정규화한
 * 값과 바이트 단위로 같아야 하기 때문이다(types/attachment.ts 참조).
 *
 * 로컬 업로드(PUT /{id}/upload)는 S3 presigned PUT과 달리 서명이 인가를 대신하지 않고
 * 일반 API처럼 Authorization: Bearer로 인가하므로(AttachmentController.java 주석), 토큰을
 * 직접 실어 보낸다.
 */
export async function uploadToUrl(uploadUrl: string, file: File, contentType: string): Promise<void> {
  const headers = new Headers({ "Content-Type": contentType })

  // Authorization 헤더는 로컬 업로드(백엔드 자체 엔드포인트)일 때만 붙인다. S3 presigned URL은
  // 쿼리스트링의 서명 자체가 인증 수단이라, Authorization 헤더를 함께 보내면 S3가 "두 인증
  // 방식을 동시에 쓸 수 없다"(400 InvalidArgument: Only one auth mechanism allowed)며 거부한다.
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL
  const isLocalUpload = apiBaseUrl !== undefined && uploadUrl.startsWith(apiBaseUrl)
  if (isLocalUpload) {
    const token = getStoredToken()
    if (token) {
      headers.set("Authorization", `Bearer ${token}`)
    }
  }

  let response: Response
  try {
    response = await fetch(uploadUrl, { method: "PUT", headers, body: file })
  } catch {
    throw new NetworkError()
  }

  if (!response.ok) {
    let message = "파일 업로드에 실패했습니다."
    try {
      const json = (await response.json()) as ApiResponse<unknown>
      message = json.error?.message ?? message
    } catch {
      // 본문이 ApiResponse 형식이 아니면 기본 메시지를 쓴다.
    }
    throw new Error(message)
  }
}

export function completeAttachment(attachmentId: number): Promise<AttachmentViewResponse> {
  return apiFetch<AttachmentViewResponse>(`/api/v1/attachments/${attachmentId}/complete`, {
    method: "POST",
  })
}

export function getViewUrl(attachmentId: number): Promise<AttachmentViewResponse> {
  return apiFetch<AttachmentViewResponse>(`/api/v1/attachments/${attachmentId}/url`)
}

export function deleteAttachment(attachmentId: number): Promise<void> {
  return apiFetch<void>(`/api/v1/attachments/${attachmentId}`, { method: "DELETE" })
}
