// React Query 쿼리 키 규약. CLAUDE.md 9장.
// 낙관적 업데이트의 캐시 수정·롤백 대상이 명확해야 하므로, 화면에서 배열을 직접 조립하지 않고
// 이 팩토리 함수만 거친다 — 오탈자로 인한 키 불일치를 여기서 원천 차단한다.

export interface TodosQueryParams {
  page: number
  size: number
  completed?: boolean
  keyword?: string
}

export function todosKey(params: TodosQueryParams) {
  return ["todos", params] as const
}

export function todoKey(id: number) {
  return ["todos", id] as const
}

export function authMeKey() {
  return ["auth", "me"] as const
}
