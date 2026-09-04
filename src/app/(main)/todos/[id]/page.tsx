"use client"

// 상세(수정) 화면. 보기/편집 모드를 나누지 않고 진입 즉시 편집 가능하다(CLAUDE.md 7장).
// TodoForm에 initialTodo+onDelete를 넘겨 삭제 버튼을 노출하고, useLeaveConfirm으로
// 이탈 확인 3계층을 연결한다.

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { useDeleteTodo, useUpdateTodo } from "@/hooks/useTodos"
import { useLeaveConfirm } from "@/hooks/useLeaveConfirm"
import { ApiRequestError, apiFetch } from "@/lib/apiClient"
import { getErrorMessage } from "@/lib/errorMessages"
import { todoKey } from "@/lib/queryKeys"
import { TodoForm } from "@/components/todo/TodoForm"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import type { TodoCreateRequest, TodoResponse, TodoUpdateRequest } from "@/types/todo"

export default function TodoDetailPage() {
  const { id: idParam } = useParams<{ id: string }>()
  const id = Number(idParam)
  const router = useRouter()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: todoKey(id),
    queryFn: () => apiFetch<TodoResponse>(`/api/v1/todos/${id}`),
  })

  const updateTodo = useUpdateTodo()
  // 목록 컨텍스트 밖(상세 화면)이라 캐시 조작·페이지 이동 로직은 사실상 no-op이고,
  // mutateAsync + onSettled의 목록 캐시 무효화만 활용한다.
  const deleteTodo = useDeleteTodo({ page: 0, size: 10 })

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const { confirmAndLeave } = useLeaveConfirm(dirty)

  async function handleSubmit(payload: TodoCreateRequest | TodoUpdateRequest): Promise<boolean> {
    setSubmitError(null)
    try {
      await updateTodo.mutateAsync({ id, body: payload })
      toast.success("할 일이 수정되었습니다.")
      router.push("/todos")
      return true
    } catch (err) {
      setSubmitError(getErrorMessage(err))
      return false
    }
  }

  async function handleDelete() {
    if (!window.confirm("이 할 일을 삭제하시겠습니까?")) return
    try {
      await deleteTodo.mutateAsync(id)
      router.push("/todos")
    } catch (err) {
      window.alert(getErrorMessage(err))
    }
  }

  const isNotFound = error instanceof ApiRequestError && error.code === "TODO_NOT_FOUND"

  if (isNotFound) {
    return (
      <EmptyState
        title="할 일을 찾을 수 없습니다"
        action={{ label: "목록으로 가기", onClick: () => router.push("/todos") }}
      />
    )
  }

  if (error) {
    return <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">할 일 수정</h1>
        <Button type="button" variant="ghost" onClick={() => confirmAndLeave("/todos")}>
          목록으로
        </Button>
      </div>

      <TodoForm
        // data가 로딩 중(undefined)에서 실제 값으로 바뀌는 전환 시점에 한 번만 새로 마운트한다.
        // TodoForm의 title 등 내부 state는 최초 마운트 시에만 initialTodo로 초기화되므로,
        // 로딩 중에 먼저 마운트해버리면(빈 값으로 초기화) 데이터가 도착해도 폼이 비어 보인다.
        key={data ? "loaded" : "loading"}
        initialTodo={data}
        isLoading={isLoading}
        onSubmit={handleSubmit}
        onDelete={handleDelete}
        isSubmitting={updateTodo.isPending}
        submitError={submitError}
        onDirtyChange={setDirty}
      />
    </div>
  )
}
