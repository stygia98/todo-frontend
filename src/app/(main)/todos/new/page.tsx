"use client"

// 할 일 생성 화면. TodoForm을 initialTodo 없이(=신규 모드) 렌더한다.
// 취소 버튼은 useLeaveConfirm의 confirmAndLeave를 거친다 — dirty 상태면 확인 후 이동한다.

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useCreateTodo } from "@/hooks/useTodos"
import { useLeaveConfirm } from "@/hooks/useLeaveConfirm"
import { getErrorMessage } from "@/lib/errorMessages"
import { TodoForm } from "@/components/todo/TodoForm"
import { Button } from "@/components/ui/button"
import type { TodoCreateRequest, TodoUpdateRequest } from "@/types/todo"

export default function NewTodoPage() {
  const router = useRouter()
  const createTodo = useCreateTodo()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const { confirmAndLeave } = useLeaveConfirm(dirty)

  async function handleSubmit(data: TodoCreateRequest | TodoUpdateRequest): Promise<boolean> {
    setSubmitError(null)
    try {
      await createTodo.mutateAsync(data)
      router.push("/todos")
      return true
    } catch (error) {
      // 실패해도 입력은 그대로 남는다 — TodoForm이 자체 상태를 유지하므로 여기서 손댈 게 없다.
      setSubmitError(getErrorMessage(error))
      return false
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">할 일 추가</h1>
        <Button type="button" variant="ghost" onClick={() => confirmAndLeave("/todos")}>
          취소
        </Button>
      </div>

      <TodoForm
        onSubmit={handleSubmit}
        isSubmitting={createTodo.isPending}
        submitError={submitError}
        onDirtyChange={setDirty}
      />
    </div>
  )
}
