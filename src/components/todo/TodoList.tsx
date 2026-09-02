"use client"

// 목록 렌더 전용. 로딩/빈 상태/에러 분기는 상위(page.tsx)에서 처리하고,
// 이 컴포넌트는 항목이 1개 이상 있을 때만 쓰인다.

import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { TodoItem } from "@/components/todo/TodoItem"
import type { TodosQueryParams } from "@/lib/queryKeys"
import type { TodoResponse } from "@/types/todo"

interface TodoListProps {
  todos: TodoResponse[]
  params: TodosQueryParams
  onDelete: (id: number) => void
  deletingId?: number | null
}

export function TodoList({ todos, params, onDelete, deletingId }: TodoListProps) {
  const reduced = useReducedMotion()

  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence initial={false}>
        {todos.map((todo, index) => (
          <motion.div
            key={todo.id}
            layout
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{
              delay: reduced ? 0 : index * 0.03,
              duration: 0.2,
            }}
          >
            <TodoItem
              todo={todo}
              params={params}
              onDelete={() => onDelete(todo.id)}
              isDeleting={deletingId === todo.id}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
