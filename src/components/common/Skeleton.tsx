import { Skeleton as SkeletonBlock } from "@/components/ui/skeleton"

interface ListSkeletonProps {
  /** 렌더할 스켈레톤 항목 수. 목록 로딩 시 기본 3개(CLAUDE.md 9장). */
  count?: number
}

/** 목록 항목형 로딩 스켈레톤. shadcn의 기본 Skeleton 블록을 조합해 만든다. */
export function Skeleton({ count = 3 }: ListSkeletonProps) {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-4"
        >
          <SkeletonBlock className="size-5 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
