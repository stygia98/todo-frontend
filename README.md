# todo-frontend

개인용 Todo List 서비스의 프론트엔드다. Next.js(App Router) 기반으로 로그인한 사용자가 할 일을 리치 텍스트로 작성하고, 완료·삭제를 즉각적인 반응(낙관적 업데이트)으로 관리한다.

전체 스펙의 정본은 문서 저장소([`todo-project`](https://github.com/stygia98/todo-project))의 `CLAUDE.md`다. 이 저장소를 단독으로 클론했다면 해당 문서를 함께 참고한다.

## 기술 스택

| 항목 | 버전/선택 |
|---|---|
| 프레임워크 | Next.js 15 (App Router) |
| Node.js | 20 이상 (권장 22) |
| 라이브러리 | React 19, TypeScript |
| 스타일 | Tailwind CSS 4 (CSS-first 설정) |
| UI | shadcn/ui, lucide-react |
| 서버 상태 | React Query (TanStack Query v5) |
| 애니메이션 | Motion (`motion/react`) |
| 에디터 | Tiptap |
| 토스트 | shadcn/ui `sonner` |
| 날짜 | date-fns |
| HTML 정화 | DOMPurify |

## 실행

```bash
npm install --legacy-peer-deps   # shadcn/ui + React 19 peer 충돌 회피
npm run dev                      # http://localhost:3000
npm run build
```

### 환경변수

`.env.example`을 복사해 `.env.local`을 만든다.

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

todo-backend가 먼저 (또는 함께) 실행 중이어야 로그인·Todo 기능이 정상 동작한다.

## 화면 목록

| 경로 | 화면 | 인증 |
|---|---|---|
| `/login` | 로그인 (이메일 + 구글) | X |
| `/signup` | 회원가입 | X |
| `/oauth/callback` | 소셜 로그인 토큰 처리 | X |
| `/todos` | 목록 (검색·필터·페이지네이션) | O |
| `/todos/new` | 할 일 작성 (Tiptap 에디터) | O |
| `/todos/[id]` | 상세 (진입 즉시 편집 가능) | O |

## 상세 문서

- 기술 규칙 정본: [`todo-project/CLAUDE.md`](https://github.com/stygia98/todo-project/blob/main/CLAUDE.md)
- 개발 로드맵·완료 판정: [`todo-project/docs/ROADMAP.md`](https://github.com/stygia98/todo-project/blob/main/docs/ROADMAP.md)
