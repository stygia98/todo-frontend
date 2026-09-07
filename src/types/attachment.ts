// 백엔드 dto/AttachmentPresignRequest.java, AttachmentPresignResponse.java,
// AttachmentViewResponse.java와 필드명을 1:1로 맞춘다.
// complete와 /url 두 엔드포인트가 AttachmentViewResponse를 함께 쓴다(AttachmentService.java 기준).

export interface AttachmentPresignRequest {
  filename: string
  contentType: string
  fileSize: number
}

// contentType은 서버가 정규화해 그대로 돌려주는 값이다. 업로드 PUT의 Content-Type 헤더는
// file.type이 아니라 이 값을 써야 한다 — S3 presigned PUT은 서명에 Content-Type이 포함되어
// 바이트 단위로 다르면 서명 불일치가 나기 때문이다(Phase 14 대비, LocalStorageService 주석 참조).
export interface AttachmentPresignResponse {
  attachmentId: number
  uploadUrl: string
  storageKey: string
  contentType: string
}

export interface AttachmentViewResponse {
  id: number
  viewUrl: string
}
