@../CLAUDE.md

# todo-frontend

> 전체 스펙의 정본은 위에서 임포트한 부모 `CLAUDE.md`다.
> 이 문서에는 **이 저장소에서만 필요한 규칙**만 적는다. 충돌하면 부모 문서를 따른다.
> 단독 클론 시에는 임포트가 해석되지 않으므로, 문서 저장소(`todo-project`)를 함께 확인한다.

## 실행

```bash
npm install --legacy-peer-deps   # shadcn/ui + React 19 peer 충돌 회피
npm run dev                      # http://localhost:3000
npm run build
```

## 버전 고정 (임의로 올리지 않는다)

| 항목 | 버전 | 이유 |
|---|---|---|
| Next.js | **15.x** | Amplify Hosting SSR 지원 범위가 12~15다. 16으로 올리면 배포가 불가능해진다 |
| React | 19.x | |
| Tailwind CSS | 4.x | CSS-first 설정. `tailwind.config.js`를 만들지 않는다 |
| Node.js | 20 이상 | Amplify가 20·22·24만 지원한다 |

- `next`와 `eslint-config-next`의 **메이저를 항상 함께 맞춘다.** 하나만 올리면 ESLint가 깨진다.
- 애니메이션 패키지는 **`motion`**이다. `framer-motion`이 아니며, import는 **`motion/react`**에서 한다.
- **`@tiptap/extension-link`를 설치하지 않는다.** v3 StarterKit에 Link가 포함되어 있어 중복 등록이 된다.

## 디렉토리 규칙

- 소스는 전부 **`src/` 아래**에 둔다 (`src/app`, `src/components`, `src/lib`, `src/hooks`, `src/types`).
- **`public/static`을 만들지 않는다.** Amplify 예약 경로다.
- **`middleware.ts`를 만들지 않는다.** 토큰이 localStorage에 있어 middleware가 읽을 수 없다. 라우트 보호는 `(main)` 클라이언트 레이아웃에서 처리한다.
- `next.config.ts`에 **`distDir`을 설정하지 않는다.** 빌드 출력은 `.next`여야 한다.

## 자주 놓치는 것

- `useSearchParams`를 쓰는 컴포넌트는 **`<Suspense>`로 감싼다.** 없으면 `npm run dev`는 통과하고 `npm run build`에서 실패한다. 해당되는 곳은 `/oauth/callback`과 `/todos` 둘이다.
- 페이지 `page.tsx`에는 **`"use client"`**를 붙인다. 루트 `layout.tsx`만 서버 컴포넌트로 둔다.
- 다크 모드는 **`@media (prefers-color-scheme: dark)`**로 처리한다. `class` 전략을 쓰지 않는다(토글 UI가 범위 밖이라 FOUC만 생긴다).
- 본문 HTML은 **`editor.commands.setContent()` 직전에** `lib/sanitize.ts`(DOMPurify)를 거친다. 이 앱에는 `dangerouslySetInnerHTML`이 없다.

## 주석·문서

모든 주석과 문서는 **한글**로 작성한다. 변수명·함수명은 영어.
