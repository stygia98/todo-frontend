import {
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
} from "lucide-react"

import { Button } from "@/components/ui/button"

interface PaginationProps {
  /**
   * 1부터 시작하는 화면 표시용 페이지 번호다. 백엔드 목록 API의 page는 0부터
   * 시작하므로(CLAUDE.md 5장) 호출부에서 currentPage - 1로 변환해 API에 넘긴다.
   */
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}

const WINDOW_SIZE = 5

/** 현재 페이지 주변 최대 5개의 페이지 번호 창을 계산한다. */
function getPageWindow(currentPage: number, totalPages: number): number[] {
  const half = Math.floor(WINDOW_SIZE / 2)
  let start = Math.max(1, currentPage - half)
  const end = Math.min(totalPages, start + WINDOW_SIZE - 1)
  start = Math.max(1, end - WINDOW_SIZE + 1)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
}

/**
 * 공용 페이지네이션. 페이지 수가 1 이하면 아무것도 렌더하지 않는다.
 * 데스크톱은 처음/이전/번호/다음/마지막을, 모바일은 "3 / 12" 축약 표시를 쓴다.
 */
export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = getPageWindow(currentPage, totalPages)
  const isFirst = currentPage <= 1
  const isLast = currentPage >= totalPages

  return (
    <nav aria-label="페이지 네비게이션" className="flex items-center justify-center">
      {/* 데스크톱: 처음/이전/번호/다음/마지막 */}
      <div className="hidden items-center gap-1 sm:flex">
        <Button
          variant="outline"
          size="icon-sm"
          disabled={isFirst}
          onClick={() => onPageChange(1)}
          aria-label="처음 페이지"
        >
          <ChevronsLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={isFirst}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="이전 페이지"
        >
          <ChevronLeft />
        </Button>
        {pages.map((p) => (
          <Button
            key={p}
            variant={p === currentPage ? "default" : "outline"}
            size="icon-sm"
            onClick={() => onPageChange(p)}
            aria-current={p === currentPage ? "page" : undefined}
          >
            {p}
          </Button>
        ))}
        <Button
          variant="outline"
          size="icon-sm"
          disabled={isLast}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="다음 페이지"
        >
          <ChevronRight />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          disabled={isLast}
          onClick={() => onPageChange(totalPages)}
          aria-label="마지막 페이지"
        >
          <ChevronsRight />
        </Button>
      </div>

      {/* 모바일: "현재 / 전체" 축약 */}
      <div className="flex items-center gap-2 sm:hidden">
        <Button
          variant="outline"
          size="sm"
          disabled={isFirst}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="이전 페이지"
        >
          <ChevronLeft />
        </Button>
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {currentPage} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={isLast}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="다음 페이지"
        >
          <ChevronRight />
        </Button>
      </div>
    </nav>
  )
}
