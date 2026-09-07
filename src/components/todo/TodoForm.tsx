"use client"

// /todos/new와 /todos/[id]가 공유하는 폼. initialTodo 유무로 신규/수정을 구분하고
// onDelete 유무로 삭제 버튼 노출을 결정한다. 완료 체크박스는 절대 두지 않는다 —
// 완료 상태는 목록 화면(토글)에서만 바꾼다(CLAUDE.md 5장 PUT/toggle 역할 분리).

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"
import { TodoEditor } from "@/components/todo/TodoEditor"
import { FormSkeleton } from "@/components/todo/FormSkeleton"
import { injectViewUrls, toCanonicalHtml } from "@/lib/attachmentHtml"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { isValidTitle } from "@/lib/validation"
import { cn } from "@/lib/utils"
import type { Priority, TodoCreateRequest, TodoResponse, TodoUpdateRequest } from "@/types/todo"

interface TodoFormProps {
  initialTodo?: TodoResponse
  // 성공 여부를 boolean으로 돌려받아야 저장 성공 직후 dirty 기준선을 갱신할 수 있다.
  // 호출부(new/[id] 페이지)는 실패를 여기서 던지지 않고 자체적으로 삼켜 submitError로
  // 전달하므로(그래야 화면이 에러로 리렌더되지 않고 입력을 유지한다), reject 여부가 아니라
  // 반환값으로 성공/실패를 구분한다.
  onSubmit: (data: TodoCreateRequest | TodoUpdateRequest) => Promise<boolean>
  onDelete?: () => void
  isSubmitting?: boolean
  submitError?: string | null
  isLoading?: boolean
  onDirtyChange?: (dirty: boolean) => void
}

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "HIGH", label: "높음" },
  { value: "MEDIUM", label: "보통" },
  { value: "LOW", label: "낮음" },
]

// "yyyy-MM-dd"(시각 없는 LocalDate)를 로컬 자정으로 파싱한다. 시각을 붙이지 않고
// new Date("yyyy-MM-dd")로 파싱하면 UTC 자정으로 해석돼 타임존에 따라 하루 밀릴 수 있다.
function parseDueDate(value: string | null): Date | null {
  return value ? new Date(`${value}T00:00:00`) : null
}

export function TodoForm({
  initialTodo,
  onSubmit,
  onDelete,
  isSubmitting = false,
  submitError = null,
  isLoading = false,
  onDirtyChange,
}: TodoFormProps) {
  const [title, setTitle] = useState(initialTodo?.title ?? "")
  const [priority, setPriority] = useState<Priority>(initialTodo?.priority ?? "MEDIUM")
  const [dueDate, setDueDate] = useState<Date | null>(parseDueDate(initialTodo?.dueDate ?? null))
  const [content, setContent] = useState(initialTodo?.content ?? "")
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [touched, setTouched] = useState(false)
  // 이미지 업로드가 하나라도 진행 중이면 true. 업로드가 끝나기 전 저장되면 본문에
  // attachmentId가 아직 반영되지 않았거나 임시 blob src가 남을 수 있어 저장을 막는다.
  const [uploading, setUploading] = useState(false)
  // 저장 성공 시 아래에서 ref만 갱신하는데, ref 변경은 리렌더를 유발하지 않는다.
  // dirty(및 onDirtyChange)가 그 즉시 재계산되도록 강제로 한 번 리렌더시킨다.
  const [, forceRerender] = useState(0)

  // TodoEditor가 마운트 직후 정규화된 content를 한 번 올려보낸다(TodoEditor.tsx 참조).
  // 그 값을 dirty 판정의 초기 스냅샷으로 고정한다 — initialTodo.content를 그대로 쓰면
  // Tiptap이 HTML을 정규화하면서 아무것도 안 고쳐도 dirty로 오판한다(CLAUDE.md 3장).
  const initialContentRef = useRef<string | null>(null)
  function handleContentChange(html: string) {
    // 정본으로 되돌린 뒤 기준선·현재값 양쪽에 동일하게 적용한다 — 그러지 않으면 서버가
    // 내려준 만료 가능한 viewUrl이 src로 재주입될 때마다(같은 첨부라도 재발급 토큰이 다르면)
    // 아무것도 편집하지 않아도 dirty로 오판한다.
    const canonical = toCanonicalHtml(html)
    if (initialContentRef.current === null) {
      initialContentRef.current = canonical
    }
    setContent(canonical)
  }

  // id → viewUrl 매핑. TodoEditor에 넘기는 초기 content에 표시용 src를 주입할 때만 쓴다.
  const attachmentUrlMap = useMemo(
    () => new Map((initialTodo?.attachments ?? []).map((a) => [a.id, a.viewUrl])),
    [initialTodo]
  )

  // title/priority/dueDate의 dirty 기준선도 ref로 둔다. initialTodo prop에서 매 렌더 다시
  // 계산하면, 저장 성공 후 상위가 새 initialTodo를 내려줘도 그 타이밍에 의존하게 되고
  // content 기준선(ref)과 갱신 시점이 어긋난다 — 저장 성공 시 아래 handleSubmit에서
  // 네 기준선을 한 번에 같이 갱신해야 "저장 직후 dirty 즉시 해제"가 정확히 맞아떨어진다.
  const initialTitleRef = useRef(initialTodo?.title ?? "")
  const initialPriorityRef = useRef<Priority>(initialTodo?.priority ?? "MEDIUM")
  const initialDueDateRef = useRef<string | null>(initialTodo?.dueDate ?? null)

  const dueDateStr = dueDate ? format(dueDate, "yyyy-MM-dd") : null

  const dirty =
    title !== initialTitleRef.current ||
    priority !== initialPriorityRef.current ||
    dueDateStr !== initialDueDateRef.current ||
    (initialContentRef.current !== null && content !== initialContentRef.current)

  useEffect(() => {
    onDirtyChange?.(dirty)
  }, [dirty, onDirtyChange])

  const isTitleValid = isValidTitle(title)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!isTitleValid) return
    const success = await onSubmit({
      title,
      content: content || null,
      priority,
      dueDate: dueDateStr,
    })
    if (success) {
      // 방금 저장한 값을 새 기준선으로 삼는다 — 그래야 dirty가 즉시 false로 떨어져
      // 이탈 확인 가드가 풀린다(CLAUDE.md 9장). 실패 시(success=false)는 손대지 않아
      // 입력이 dirty인 채로 그대로 남는다.
      initialTitleRef.current = title
      initialPriorityRef.current = priority
      initialDueDateRef.current = dueDateStr
      if (initialContentRef.current !== null) {
        initialContentRef.current = content
      }
      forceRerender((n) => n + 1)
    }
  }

  if (isLoading) {
    return <FormSkeleton />
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {submitError && (
        <p className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {submitError}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">제목</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={touched && !isTitleValid}
        />
        {touched && !isTitleValid && (
          <p className="text-sm text-destructive">제목은 1~200자여야 합니다.</p>
        )}
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="priority">우선순위</Label>
          <Select value={priority} onValueChange={(value) => setPriority(value as Priority)}>
            <SelectTrigger id="priority" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor="dueDate">마감일</Label>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                id="dueDate"
                type="button"
                variant="outline"
                className={cn(
                  "w-full justify-start font-normal",
                  !dueDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon />
                {dueDate ? format(dueDate, "yyyy-MM-dd") : "선택 안 함"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dueDate ?? undefined}
                onSelect={(date) => {
                  setDueDate(date ?? null)
                  setCalendarOpen(false)
                }}
              />
              {dueDate && (
                <div className="border-t border-border p-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    onClick={() => setDueDate(null)}
                  >
                    마감일 지우기
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="content">내용</Label>
        <TodoEditor
          editorId="content"
          content={injectViewUrls(initialTodo?.content ?? "", attachmentUrlMap)}
          onChange={handleContentChange}
          onUploadingChange={setUploading}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        {onDelete && (
          <Button
            type="button"
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={onDelete}
          >
            삭제
          </Button>
        )}
        <Button
          type="submit"
          disabled={!isTitleValid || isSubmitting || uploading}
          className="ml-auto"
        >
          {isSubmitting ? "저장 중..." : uploading ? "이미지 업로드 중..." : "저장"}
        </Button>
      </div>
    </form>
  )
}
