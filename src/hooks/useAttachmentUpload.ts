"use client"

// 첨부 이미지 업로드 오케스트레이션. presign → uploadToUrl → complete를 순차 실행하며
// idle/uploading/error 상태를 관리한다. 어느 단계에서 실패했는지 AttachmentUploadError.stage로
// 구분해, 호출부(TodoEditor)가 실패한 이미지 노드를 정확히 찾아 처리할 수 있게 한다.

import { useCallback, useState } from "react"
import { completeAttachment, presignAttachment, uploadToUrl } from "@/lib/attachmentService"

export type AttachmentUploadStage = "presign" | "upload" | "complete"
export type AttachmentUploadStatus = "idle" | "uploading" | "error"

export class AttachmentUploadError extends Error {
  stage: AttachmentUploadStage
  // 원본 에러(보통 apiClient의 ApiRequestError/NetworkError)를 보존한다. 호출부가
  // lib/errorMessages.ts의 getErrorMessage(error.cause)로 넘겨 화면 문구를 일원화할 수 있게 한다.
  cause: unknown

  constructor(stage: AttachmentUploadStage, cause: unknown) {
    super(cause instanceof Error ? cause.message : "첨부 파일 업로드에 실패했습니다.")
    this.name = "AttachmentUploadError"
    this.stage = stage
    this.cause = cause
  }
}

export interface AttachmentUploadResult {
  attachmentId: number
  viewUrl: string
}

export function useAttachmentUpload() {
  const [status, setStatus] = useState<AttachmentUploadStatus>("idle")

  const upload = useCallback(
    async (
      file: File,
      // presign 응답을 받은 직후, uploadToUrl이 끝나기 전에 호출된다. 호출부(TodoEditor)가
      // 이 시점에 attachmentId를 노드에 먼저 기록해야, 업로드 도중 사용자가 저장을 눌러도
      // 본문에 attachmentId가 이미 박혀 있다(CLAUDE.md 첨부 설계 — todo_id NULL 허용 참조).
      onAttachmentIdAssigned?: (attachmentId: number) => void
    ): Promise<AttachmentUploadResult> => {
      setStatus("uploading")

      const presigned = await presignAttachment(file).catch((cause) => {
        setStatus("error")
        throw new AttachmentUploadError("presign", cause)
      })

      onAttachmentIdAssigned?.(presigned.attachmentId)

      await uploadToUrl(presigned.uploadUrl, file, presigned.contentType).catch((cause) => {
        setStatus("error")
        throw new AttachmentUploadError("upload", cause)
      })

      const completed = await completeAttachment(presigned.attachmentId).catch((cause) => {
        setStatus("error")
        throw new AttachmentUploadError("complete", cause)
      })

      setStatus("idle")
      return { attachmentId: presigned.attachmentId, viewUrl: completed.viewUrl }
    },
    []
  )

  return { status, upload }
}
