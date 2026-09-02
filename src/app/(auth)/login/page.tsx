"use client"

// ?error=email_conflict를 읽으려면 useSearchParams가 필요하다. Next.js 15는 이를 쓰는 컴포넌트를
// Suspense로 감싸지 않으면 npm run build가 프리렌더 단계에서 실패한다(CLAUDE.md 9장).

import { Suspense, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { getErrorMessage } from "@/lib/errorMessages"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/common/Skeleton"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { login } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const showEmailConflictBanner = searchParams.get("error") === "email_conflict"

  async function submitLogin() {
    setIsSubmitting(true)
    setErrorMessage(null)
    try {
      await login({ email, password })
      router.push("/todos")
    } catch (error) {
      // LoginRequest는 @Email 검증이 없다(계정 존재 비노출 설계). 형식 오류와 자격증명 오류를
      // 같은 문구로 묶어야 하므로 isLoginAttempt를 넘긴다 — getErrorMessage가 통합 문구를 낸다.
      setErrorMessage(getErrorMessage(error, { isLoginAttempt: true }))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void submitLogin()
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-xl font-semibold">로그인</h1>

      {showEmailConflictBanner && (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground">
          이미 이메일로 가입된 계정입니다. 이메일로 로그인해 주세요.
        </p>
      )}

      {errorMessage && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span>{errorMessage}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onClick={() => void submitLogin()}
          >
            다시 시도
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">이메일</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">비밀번호</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "로그인 중..." : "로그인"}
        </Button>
      </form>

      <Button asChild variant="outline">
        <a href={`${API_BASE_URL}/oauth2/authorization/google`}>구글로 계속하기</a>
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        계정이 없으신가요?{" "}
        <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
          회원가입
        </Link>
      </p>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Skeleton count={1} />}>
      <LoginForm />
    </Suspense>
  )
}
