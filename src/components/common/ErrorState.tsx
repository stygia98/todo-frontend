import { AlertCircle } from "lucide-react"

import { Button } from "@/components/ui/button"

interface ErrorStateProps {
  message: string
  /**
   * 필수 prop이다. 선택 prop으로 두면 호출부가 빠뜨려도 타입 검사를 통과해
   * 재시도 버튼 없는 에러 화면이 생길 수 있다(CLAUDE.md 8장, UX-04).
   */
  onRetry: () => void
}

/** 인라인 에러 카드. 항상 재시도 버튼과 함께 렌더한다. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-8 text-center">
      <AlertCircle className="size-8 text-destructive" aria-hidden="true" />
      <p className="text-sm text-foreground">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  )
}
