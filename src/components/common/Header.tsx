import { Button } from "@/components/ui/button"

interface HeaderProps {
  nickname?: string
  onLogout?: () => void
}

/**
 * 인증 화면 공통 헤더. Phase 6 시점에는 useAuth 훅이 아직 없어 값을 직접 읽지 않고
 * props로만 받는다 — Phase 7에서 useAuth의 결과를 그대로 꽂아 넣으면 완성된다.
 * nickname이 없으면(로딩 중이거나 미인증) 닉네임·로그아웃 자리를 렌더하지 않는다.
 */
export function Header({ nickname, onLogout }: HeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-6">
      <span className="text-base font-semibold">Todo List</span>
      {nickname && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{nickname}</span>
          {onLogout && (
            <Button variant="ghost" size="sm" onClick={onLogout}>
              로그아웃
            </Button>
          )}
        </div>
      )}
    </header>
  )
}
