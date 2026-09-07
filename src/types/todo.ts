// 백엔드 domain/Priority.java, dto/TodoResponse.java, dto/TodoCreateRequest.java,
// dto/TodoUpdateRequest.java, dto/TodoToggleRequest.java와 필드명·순서를 1:1로 맞춘다.

import type { AttachmentViewResponse } from "@/types/attachment"

export type Priority = "HIGH" | "MEDIUM" | "LOW"

export interface TodoResponse {
  id: number
  title: string
  content: string | null
  completed: boolean
  priority: Priority
  dueDate: string | null // LocalDate → "yyyy-MM-dd"
  createdAt: string // Instant → ISO-8601 UTC 문자열
  updatedAt: string
  // 백엔드 record TodoResponse.AttachmentView(id, viewUrl)와 필드가 같아 그대로 재사용한다.
  attachments: AttachmentViewResponse[]
}

export interface TodoCreateRequest {
  title: string
  content?: string | null
  priority?: Priority | null
  dueDate?: string | null
}

// ⚠️ completed 필드가 없다. 완료 상태는 TodoToggleRequest로만 바꾼다(CLAUDE.md 5장).
// PUT은 전체 교체이므로 화면은 title·content·priority·dueDate 네 필드를 모두 보낸다.
export interface TodoUpdateRequest {
  title: string
  content?: string | null
  priority?: Priority | null
  dueDate?: string | null
}

export interface TodoToggleRequest {
  completed: boolean
}
