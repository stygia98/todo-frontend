"use client"

// Todo 한 행. 체크박스·제목(취소선)·우선순위 뱃지·마감일·삭제 버튼으로 구성한다(PRD 5.5).

import Link from "next/link"
import { format } from "date-fns"
import { Trash2 } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useToggleTodo } from "@/hooks/useTodos"
import type { TodosQueryParams } from "@/lib/queryKeys"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Priority, TodoResponse } from "@/types/todo"

interface TodoItemProps {
  todo: TodoResponse
  params: TodosQueryParams
  onDelete: () => void
  isDeleting?: boolean
}

const PRIORITY_LABEL: Record<Priority, string> = {
  HIGH: "높음",
  MEDIUM: "보통",
  LOW: "낮음",
}

// CLAUDE.md 8장 우선순위 3색 — globals.css @theme의 --color-priority-* 토큰을 그대로 쓴다.
const PRIORITY_CLASS: Record<Priority, string> = {
  HIGH: "bg-priority-high/10 text-priority-high",
  MEDIUM: "bg-priority-medium/10 text-priority-medium",
  LOW: "bg-priority-low/10 text-priority-low",
}

export function TodoItem({
  todo,
  params,
  onDelete,
  isDeleting,
}: TodoItemProps) {
  const toggle = useToggleTodo(todo.id, params)
  const reduced = useReducedMotion()

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border border-border bg-card p-4",
        isDeleting && "opacity-50"
      )}
    >
      {/* spring은 2개 keyframe만 지원해([1,1.15,1] 불가) key를 completed로 바꿔 매 토글마다
          1.15 → 1로 튕기는 리마운트 방식을 쓴다. reduced면 initial을 꺼서 애니메이션 없이 즉시 렌더. */}
      <motion.div
        key={`${todo.id}-${todo.completed}`}
        initial={reduced ? false : { scale: 1.15 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", duration: 0.2 }}
      >
        <Checkbox
          checked={todo.completed}
          onCheckedChange={(checked) => toggle.mutate(checked === true)}
          disabled={toggle.isPending || isDeleting}
          aria-label={todo.completed ? "완료 취소" : "완료 처리"}
        />
      </motion.div>
      <Link href={`/todos/${todo.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-base font-semibold",
            todo.completed && "text-muted-foreground line-through"
          )}
        >
          {todo.title}
        </span>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
            PRIORITY_CLASS[todo.priority]
          )}
        >
          {PRIORITY_LABEL[todo.priority]}
        </span>
        {todo.dueDate && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {format(new Date(todo.dueDate), "MM.dd")}
          </span>
        )}
      </Link>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onDelete}
        disabled={isDeleting}
        aria-label="삭제"
      >
        <Trash2 />
      </Button>
    </div>
  )
}
