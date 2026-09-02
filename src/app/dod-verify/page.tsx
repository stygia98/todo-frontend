"use client"

import { useState } from "react"

import { Pagination } from "@/components/common/Pagination"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { Skeleton } from "@/components/common/Skeleton"
import { apiFetch, setStoredToken } from "@/lib/apiClient"
import { getErrorMessage } from "@/lib/errorMessages"

export default function DodVerifyPage() {
  const [page1, setPage1] = useState(1)
  const [page2, setPage2] = useState(3)
  const [retryCount, setRetryCount] = useState(0)
  const [networkResult, setNetworkResult] = useState<string>("")
  const [unwrapResult, setUnwrapResult] = useState<string>("")
  const [authResult, setAuthResult] = useState<string>("")

  return (
    <div className="flex flex-col gap-10 p-8">
      <section>
        <h2 className="mb-2 text-sm font-semibold">Pagination — totalPages=1 (null 기대)</h2>
        <div data-testid="pagination-single" className="border border-dashed border-border p-2">
          <Pagination currentPage={1} totalPages={1} onPageChange={() => {}} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Pagination — totalPages=12, currentPage={page1}</h2>
        <Pagination currentPage={page1} totalPages={12} onPageChange={setPage1} />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Pagination — 모바일 축약 확인용(currentPage={page2}/5)</h2>
        <Pagination currentPage={page2} totalPages={5} onPageChange={setPage2} />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">EmptyState</h2>
        <EmptyState
          title="아직 할 일이 없어요"
          description="새 할 일을 추가해 보세요."
          action={{ label: "할 일 추가", onClick: () => {} }}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">ErrorState (재시도 클릭: {retryCount}회)</h2>
        <ErrorState
          message="일시적인 오류가 발생했습니다. 다시 시도해 주세요."
          onRetry={() => setRetryCount((c) => c + 1)}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Skeleton</h2>
        <Skeleton count={3} />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">apiClient — 언래핑 확인</h2>
        <button
          type="button"
          className="rounded-md border border-border px-3 py-1.5 text-sm"
          onClick={async () => {
            const originalFetch = window.fetch
            window.fetch = async () =>
              new Response(
                JSON.stringify({ success: true, data: { id: 1, title: "언래핑 테스트" }, error: null }),
                { status: 200 }
              )
            try {
              const data = await apiFetch<{ id: number; title: string }>("/api/v1/todos/1")
              setUnwrapResult(JSON.stringify(data))
            } finally {
              window.fetch = originalFetch
            }
          }}
        >
          성공 응답 언래핑 테스트
        </button>
        <p className="mt-2 text-sm" data-testid="unwrap-result">{unwrapResult}</p>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">apiClient — 401 처리 확인</h2>
        <button
          type="button"
          className="rounded-md border border-border px-3 py-1.5 text-sm"
          onClick={async () => {
            setStoredToken("dummy-token-before-401")
            const originalFetch = window.fetch
            window.fetch = async () =>
              new Response(
                JSON.stringify({
                  success: false,
                  data: null,
                  error: { code: "UNAUTHORIZED", message: "인증이 필요합니다." },
                }),
                { status: 401 }
              )
            try {
              await apiFetch("/api/v1/auth/me")
              setAuthResult("에러가 던져지지 않음 — 실패")
            } catch (e) {
              const tokenAfter = window.localStorage.getItem("accessToken")
              setAuthResult(
                `던져진 에러 code=${(e as { code?: string }).code}, 토큰 삭제됨=${tokenAfter === null}`
              )
            } finally {
              window.fetch = originalFetch
            }
          }}
        >
          401 응답 테스트
        </button>
        <p className="mt-2 text-sm" data-testid="auth-result">{authResult}</p>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">errorMessages — 실제 네트워크 실패</h2>
        <button
          type="button"
          className="rounded-md border border-border px-3 py-1.5 text-sm"
          onClick={async () => {
            try {
              await apiFetch("/api/v1/todos")
              setNetworkResult("에러가 던져지지 않음 — 실패")
            } catch (e) {
              setNetworkResult(getErrorMessage(e))
            }
          }}
        >
          존재하지 않는 서버로 실제 요청
        </button>
        <p className="mt-2 text-sm" data-testid="network-result">{networkResult}</p>
      </section>
    </div>
  )
}
