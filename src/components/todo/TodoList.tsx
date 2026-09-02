"use client"

// 목록 렌더 전용. 로딩/빈 상태/에러 분기는 상위(page.tsx)에서 처리하고,
// 이 컴포넌트는 항목이 1개 이상 있을 때만 쓰인다.

import { TodoItem } from "@/components/todo/TodoItem"
import type { TodoResponse } from "@/types/todo"

interface TodoListProps {
  todos: TodoResponse[]
  onToggle: (id: number, completed: boolean) => void
  onDelete: (id: number) => void
  togglingId?: number | null
  deletingId?: number | null
}

export function TodoList({
  todos,
  onToggle,
  onDelete,
  togglingId,
  deletingId,
}: TodoListProps) {
  return (
    <div className="flex flex-col gap-3">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={(completed) => onToggle(todo.id, completed)}
          onDelete={() => onDelete(todo.id)}
          isToggling={togglingId === todo.id}
          isDeleting={deletingId === todo.id}
        />
      ))}
    </div>
  )
}
