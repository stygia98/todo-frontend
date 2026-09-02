"use client"

// 회원가입 화면. 이메일·비밀번호·닉네임을 실시간(onChange) 검증해 서버 400 없이도
// 클라이언트에서 선제 차단한다(ROADMAP DoD 2). 폼 라이브러리는 쓰지 않는다.

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import * as authService from "@/lib/authService"
import { ApiRequestError, setStoredToken } from "@/lib/apiClient"
import { authMeKey } from "@/lib/queryKeys"
import { getErrorMessage } from "@/lib/errorMessages"
import { isValidEmail, isValidNickname, isValidPasswordLength } from "@/lib/validation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// isValidPasswordLength는 통과 여부만 반환하므로, 어느 조건을 위반했는지 안내하려면
// 최소 길이(문자)와 최대 길이(바이트)를 따로 검사해야 한다(CLAUDE.md 4장).
function getPasswordError(value: string): string | null {
  if (value.length < 6) {
    return "비밀번호는 6자 이상이어야 합니다."
  }
  const byteLength = new TextEncoder().encode(value).length
  if (byteLength > 72) {
    return "비밀번호가 너무 깁니다. (한글은 1자가 3바이트로 계산됩니다)"
  }
  return null
}

interface TouchedState {
  email: boolean
  password: boolean
  nickname: boolean
}

export default function SignupPage() {
  const router = useRouter()
  const queryClient = useQueryClient()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [nickname, setNickname] = useState("")
  // 첫 렌더(빈 칸)에는 에러를 보여주지 않는다. 사용자가 실제로 입력을 시작한 필드만 검증 결과를 노출한다.
  const [touched, setTouched] = useState<TouchedState>({
    email: false,
    password: false,
    nickname: false,
  })
  const [emailServerError, setEmailServerError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const emailError =
    touched.email && !isValidEmail(email) ? "올바른 이메일 형식이 아닙니다." : null
  const passwordError = touched.password ? getPasswordError(password) : null
  const nicknameError =
    touched.nickname && !isValidNickname(nickname) ? "닉네임은 1~50자여야 합니다." : null

  const isFormValid =
    isValidEmail(email) && isValidPasswordLength(password) && isValidNickname(nickname)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setTouched({ email: true, password: true, nickname: true })
    if (!isFormValid) return

    setIsSubmitting(true)
    setFormError(null)
    setEmailServerError(null)
    try {
      const res = await authService.signup({ email, password, nickname })
      setStoredToken(res.token)
      await queryClient.invalidateQueries({ queryKey: authMeKey() })
      router.push("/todos")
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "EMAIL_DUPLICATED") {
        setEmailServerError(getErrorMessage(error))
      } else {
        setFormError(getErrorMessage(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-xl font-semibold">회원가입</h1>

      {formError && (
        <p className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {formError}
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">이메일</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setEmailServerError(null)
              setTouched((t) => (t.email ? t : { ...t, email: true }))
            }}
            aria-invalid={!!(emailError || emailServerError)}
          />
          {(emailError || emailServerError) && (
            <p className="text-sm text-destructive">{emailError ?? emailServerError}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password">비밀번호</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setTouched((t) => (t.password ? t : { ...t, password: true }))
            }}
            aria-invalid={!!passwordError}
          />
          {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="nickname">닉네임</Label>
          <Input
            id="nickname"
            type="text"
            autoComplete="nickname"
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value)
              setTouched((t) => (t.nickname ? t : { ...t, nickname: true }))
            }}
            aria-invalid={!!nicknameError}
          />
          {nicknameError && <p className="text-sm text-destructive">{nicknameError}</p>}
        </div>

        <Button type="submit" disabled={!isFormValid || isSubmitting}>
          {isSubmitting ? "가입 중..." : "회원가입"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        이미 계정이 있으신가요?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          로그인
        </Link>
      </p>
    </div>
  )
}
