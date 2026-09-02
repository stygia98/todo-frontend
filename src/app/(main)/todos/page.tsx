"use client"

// 할 일 목록 화면. 검색어·완료 필터·페이지는 useState가 아니라 URL 쿼리로 관리한다
// (CLAUDE.md 9장). useSearchParams를 쓰므로 내부 컴포넌트를 Suspense로 감싼다.

import { Suspense, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Plus } from "lucide-react"
import { useDeleteTodo, useTodos, useToggleTodo, useUpdateTodosQuery } from "@/hooks/useTodos"
import { getErrorMessage } from "@/lib/errorMessages"
import type { TodosQueryParams } from "@/lib/queryKeys"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { Skeleton } from "@/components/common/Skeleton"
import { Pagination } from "@/components/common/Pagination"
import { TodoList } from "@/components/todo/TodoList"

const PAGE_SIZE = 10

function parseParams(searchParams: URLSearchParams): TodosQueryParams {
  const pageRaw = Number(searchParams.get("page"))
  const page = Number.isInteger(pageRaw) && pageRaw >= 0 ? pageRaw : 0

  const completedRaw = searchParams.get("completed")
  const completed =
    completedRaw === "true" ? true : completedRaw === "false" ? false : undefined

  const keyword = searchParams.get("keyword") ?? ""

  return { page, size: PAGE_SIZE, completed, keyword: keyword || undefined }
}

function TodosPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const updateQuery = useUpdateTodosQuery()

  const params = parseParams(searchParams)
  const { data, isPending, isError, error, refetch } = useTodos(params)
  const toggleMutation = useToggleTodo()
  const deleteMutation = useDeleteTodo(params)

  // 검색 input의 표시값은 URL(params.keyword)에서 직접 읽지 않고 로컬 상태로 둔다.
  // URL을 그대로 value로 쓰면 router.replace가 반영되기까지의 리렌더 지연 동안
  // 한글 IME 조합 중인 글자가 끊겨 마지막 한 글자만 남는 문제가 생긴다(브라우저 실측 확인).
  // 뒤로가기처럼 이 input이 아닌 경로로 URL이 바뀐 경우에만 로컬 상태를 따라간다.
  const [keywordInput, setKeywordInput] = useState(params.keyword ?? "")
  const keywordSyncedRef = useRef(params.keyword ?? "")

  useEffect(() => {
    const urlKeyword = params.keyword ?? ""
    if (urlKeyword !== keywordSyncedRef.current) {
      keywordSyncedRef.current = urlKeyword
      setKeywordInput(urlKeyword)
    }
  }, [params.keyword])

  function handleToggle(id: number, completed: boolean) {
    void toggleMutation.mutateAsync({ id, completed })
  }

  function handleDelete(id: number) {
    void deleteMutation.mutateAsync(id)
  }

  function handleKeywordChange(value: string) {
    setKeywordInput(value)
    keywordSyncedRef.current = value
    updateQuery({ ...params, keyword: value || undefined, page: 0 })
  }

  function handleCompletedChange(value: string) {
    const completed = value === "true" ? true : value === "false" ? false : undefined
    updateQuery({ ...params, completed, page: 0 })
  }

  function handlePageChange(displayPage: number) {
    updateQuery({ ...params, page: displayPage - 1 })
  }

  const filterSection = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <Input
        type="text"
        placeholder="제목으로 검색"
        value={keywordInput}
        onChange={(e) => handleKeywordChange(e.target.value)}
        className="sm:max-w-xs"
      />
      <select
        value={params.completed === undefined ? "" : String(params.completed)}
        onChange={(e) => handleCompletedChange(e.target.value)}
        className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <option value="">전체</option>
        <option value="false">미완료</option>
        <option value="true">완료</option>
      </select>
      <Button asChild>
        <Link href="/todos/new">
          <Plus />할 일 추가
        </Link>
      </Button>
    </div>
  )

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        {filterSection}
        <Skeleton />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col gap-6">
        {filterSection}
        <ErrorState message={getErrorMessage(error)} onRetry={() => refetch()} />
      </div>
    )
  }

  const isFiltered = params.completed !== undefined || !!params.keyword

  if (data.content.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        {filterSection}
        {isFiltered ? (
          <EmptyState title="검색 결과가 없어요" description="다른 검색어나 필터를 시도해 보세요." />
        ) : (
          <EmptyState
            title="아직 할 일이 없어요"
            description="새로운 할 일을 추가해 보세요."
            action={{ label: "할 일 추가", onClick: () => router.push("/todos/new") }}
          />
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {filterSection}
      <TodoList
        todos={data.content}
        onToggle={handleToggle}
        onDelete={handleDelete}
        togglingId={toggleMutation.isPending ? toggleMutation.variables?.id : null}
        deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
      />
      <Pagination
        currentPage={data.page + 1}
        totalPages={data.totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  )
}

export default function TodosPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <TodosPageInner />
    </Suspense>
  )
}
