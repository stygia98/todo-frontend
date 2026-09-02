"use client"

// 이탈 확인 3계층 훅(CLAUDE.md 9장). App Router에는 Pages Router의 router.events나
// 공식 내비게이션 차단 API가 없어 beforeunload 하나로는 앱 내부 이동을 막지 못한다.
//
// (1) beforeunload      — 새로고침·탭 닫기·주소창 직접 이동
// (2) confirmAndLeave() — 페이지 내 "취소"·"목록으로" 버튼 클릭(호출부가 직접 호출)
// (3) popstate          — 브라우저 뒤로가기, 취소 시 history.pushState로 되돌린다

import { useCallback, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"

const LEAVE_CONFIRM_MESSAGE = "변경 사항이 저장되지 않았습니다. 이 페이지를 나가시겠습니까?"

export function useLeaveConfirm(isDirty: boolean) {
  const router = useRouter()

  // beforeunload·popstate 리스너는 마운트 시 한 번만 등록한다. isDirty를 그대로 의존성에
  // 넣으면 값이 바뀔 때마다 리스너를 떼었다 다시 붙여야 하므로, 최신 값을 ref로 들고 있다가
  // 이벤트 발생 시점에 읽는다.
  const isDirtyRef = useRef(isDirty)
  useEffect(() => {
    isDirtyRef.current = isDirty
  }, [isDirty])

  // (1) 새로고침 · 탭 닫기 · 주소창 직접 이동
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirtyRef.current) return
      e.preventDefault()
      e.returnValue = ""
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [])

  // dirty가 true로 바뀌는 순간 더미 history 엔트리를 하나 쌓아둔다. 그래야 뒤로가기 첫 클릭이
  // 이 더미 엔트리만 소비하며 popstate를 발생시켜, 실제로 이전 페이지를 떠나기 전에
  // 확인할 기회가 생긴다(CLAUDE.md 9장 "popstate 리스너 + 취소 시 history.pushState로 되돌리기").
  const sentinelPushedRef = useRef(false)
  useEffect(() => {
    if (isDirty && !sentinelPushedRef.current) {
      window.history.pushState(null, "", window.location.href)
      sentinelPushedRef.current = true
    }
    if (!isDirty) {
      sentinelPushedRef.current = false
    }
  }, [isDirty])

  // (3) 브라우저 뒤로가기
  useEffect(() => {
    function handlePopState() {
      if (!isDirtyRef.current) return
      const leave = window.confirm(LEAVE_CONFIRM_MESSAGE)
      if (leave) {
        // 재진입 시 다시 묻지 않도록 즉시 꺼둔다 — 아래 history.back()이 또 popstate를 낸다.
        isDirtyRef.current = false
        sentinelPushedRef.current = false
        window.history.back()
      } else {
        window.history.pushState(null, "", window.location.href)
      }
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  // (2) 페이지 내 버튼 핸들러용. dirty면 confirm 후 확인된 경우에만 이동한다.
  const confirmAndLeave = useCallback(
    (target: string) => {
      if (isDirtyRef.current && !window.confirm(LEAVE_CONFIRM_MESSAGE)) {
        return
      }
      isDirtyRef.current = false
      router.push(target)
    },
    [router]
  )

  return { confirmAndLeave }
}
