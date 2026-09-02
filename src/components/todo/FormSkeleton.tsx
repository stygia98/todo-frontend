import { Skeleton as SkeletonBlock } from "@/components/ui/skeleton"

/** TodoForm 로딩 중(상세 화면에서 initialTodo를 아직 못 받은 상태) 표시하는 폼 형태 스켈레톤. */
export function FormSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <div className="flex flex-col gap-2">
        <SkeletonBlock className="h-4 w-12" />
        <SkeletonBlock className="h-9 w-full" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex flex-1 flex-col gap-2">
          <SkeletonBlock className="h-4 w-16" />
          <SkeletonBlock className="h-9 w-full" />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <SkeletonBlock className="h-4 w-16" />
          <SkeletonBlock className="h-9 w-full" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <SkeletonBlock className="h-4 w-10" />
        <SkeletonBlock className="h-48 w-full rounded-lg" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-9 w-16" />
        <SkeletonBlock className="h-9 w-16" />
      </div>
    </div>
  )
}
