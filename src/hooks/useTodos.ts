"use client"

// Todo 데이터 계층. Phase 7 useAuth.ts와 같은 방식으로 한 파일에 모은다(Context 미사용).
// 목록 조회 1개 + mutation 4개(생성/수정/삭제/토글)를 export한다.

import { useCallback } from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { apiFetch } from "@/lib/apiClient"
import { getErrorMessage } from "@/lib/errorMessages"
import { todoKey, todosKey, type TodosQueryParams } from "@/lib/queryKeys"
import type { PageResponse } from "@/types/api"
import type {
  TodoCreateRequest,
  TodoResponse,
  TodoToggleRequest,
  TodoUpdateRequest,
} from "@/types/todo"

// completed/keyword가 undefined면 쿼리스트링에서 아예 뺀다 — 백엔드가 '미지정=전체'로 해석한다(CLAUDE.md 5장).
function buildTodosSearchParams(params: TodosQueryParams): URLSearchParams {
  const searchParams = new URLSearchParams()
  searchParams.set("page", String(params.page))
  searchParams.set("size", String(params.size))
  if (params.completed !== undefined) {
    searchParams.set("completed", String(params.completed))
  }
  if (params.keyword) {
    searchParams.set("keyword", params.keyword)
  }
  return searchParams
}

export function useTodos(params: TodosQueryParams) {
  return useQuery({
    queryKey: todosKey(params),
    queryFn: () =>
      apiFetch<PageResponse<TodoResponse>>(
        `/api/v1/todos?${buildTodosSearchParams(params)}`
      ),
  })
}

export function useCreateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: TodoCreateRequest) =>
      apiFetch<TodoResponse>("/api/v1/todos", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] })
    },
  })
}

export function useUpdateTodo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: TodoUpdateRequest }) =>
      apiFetch<TodoResponse>(`/api/v1/todos/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(todoKey(data.id), data)
      queryClient.invalidateQueries({ queryKey: ["todos"] })
    },
  })
}

interface ToggleTodoContext {
  previousList: PageResponse<TodoResponse> | undefined
  previousDetail: TodoResponse | undefined
}

/**
 * id별로 개별 훅 인스턴스를 만들어 scope로 같은 항목의 연속 요청을 직렬화한다(CLAUDE.md 9장 방법 1).
 * scope는 useMutation 호출 시점에 고정되는 정적 옵션이라, 페이지에서 한 번만 호출하는
 * 구조로는 항목별 scope를 줄 수 없다 — 이 훅은 TodoItem이 자신의 id로 직접 호출해야 한다.
 */
export function useToggleTodo(id: number, params: TodosQueryParams) {
  const queryClient = useQueryClient()

  return useMutation<TodoResponse, unknown, boolean, ToggleTodoContext>({
    scope: { id: `todo-toggle-${id}` },
    mutationFn: (completed: boolean) => {
      const body: TodoToggleRequest = { completed }
      return apiFetch<TodoResponse>(`/api/v1/todos/${id}/toggle`, {
        method: "PATCH",
        body: JSON.stringify(body),
      })
    },
    onMutate: async (completed: boolean) => {
      await queryClient.cancelQueries({ queryKey: todosKey(params) })
      await queryClient.cancelQueries({ queryKey: todoKey(id) })
      const previousList = queryClient.getQueryData<PageResponse<TodoResponse>>(
        todosKey(params)
      )
      const previousDetail = queryClient.getQueryData<TodoResponse>(todoKey(id))
      if (previousList) {
        queryClient.setQueryData<PageResponse<TodoResponse>>(todosKey(params), {
          ...previousList,
          content: previousList.content.map((todo) =>
            todo.id === id ? { ...todo, completed } : todo
          ),
        })
      }
      if (previousDetail) {
        queryClient.setQueryData<TodoResponse>(todoKey(id), {
          ...previousDetail,
          completed,
        })
      }
      return { previousList, previousDetail }
    },
    onError: (error, _completed, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(todosKey(params), context.previousList)
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(todoKey(id), context.previousDetail)
      }
      toast.error(getErrorMessage(error))
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] })
    },
  })
}

interface DeleteTodoContext {
  previous: PageResponse<TodoResponse> | undefined
}

/**
 * 삭제는 Phase 8부터 낙관적 업데이트로 구현한다(ROADMAP DoD가 이미 요구).
 * - onMutate: 현재 파라미터의 목록 캐시를 스냅샷하고 해당 항목만 제거한다.
 * - onError: 스냅샷으로 롤백한다.
 * - onSuccess에서만 '남은 항목 0개 + page>0'이면 이전 페이지로 이동한다.
 *   onMutate에서 이동하면 쿼리 키가 바뀌어 롤백이 사용자가 보고 있지 않은 캐시에 적용된다
 *   (CLAUDE.md 9장 경계 상황 처리).
 */
export function useDeleteTodo(params: TodosQueryParams) {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation<null, unknown, number, DeleteTodoContext>({
    mutationFn: (id: number) =>
      apiFetch<null>(`/api/v1/todos/${id}`, { method: "DELETE" }),
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: todosKey(params) })
      const previous = queryClient.getQueryData<PageResponse<TodoResponse>>(
        todosKey(params)
      )
      if (previous) {
        queryClient.setQueryData<PageResponse<TodoResponse>>(todosKey(params), {
          ...previous,
          content: previous.content.filter((todo) => todo.id !== id),
          totalElements: Math.max(0, previous.totalElements - 1),
        })
      }
      return { previous }
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(todosKey(params), context.previous)
      }
      toast.error(getErrorMessage(error))
    },
    onSuccess: () => {
      const current = queryClient.getQueryData<PageResponse<TodoResponse>>(
        todosKey(params)
      )
      if (params.page > 0 && current && current.content.length === 0) {
        const searchParams = buildTodosSearchParams({
          ...params,
          page: params.page - 1,
        })
        router.push(`/todos?${searchParams}`)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] })
    },
  })
}

// TodosPageInner가 필터·페이지를 바꿀 때 router.replace로 URL을 갱신하는 공용 헬퍼.
export function useUpdateTodosQuery() {
  const router = useRouter()

  return useCallback(
    (params: TodosQueryParams) => {
      const searchParams = buildTodosSearchParams(params)
      router.replace(`/todos?${searchParams}`, { scroll: false })
    },
    [router]
  )
}
