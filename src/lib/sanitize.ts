import DOMPurify from "dompurify"

// 백엔드 HtmlSanitizer(Jsoup Safelist)와 완전히 동일한 태그·속성 집합이어야 한다(CLAUDE.md 6장).
// target·rel을 빠뜨리면 서버가 강제 주입한 rel="noopener noreferrer"가 렌더 단계에서 지워져
// tabnabbing 방어가 무효화된다.
const ALLOWED_TAGS = ["p", "br", "strong", "em", "ul", "ol", "li", "a", "code", "pre", "img"]

// 정본(저장·비교)과 표시용이 공유하는 속성. src는 여기 넣지 않는다 — 두 함수가 갈라지는 지점이다.
const ALLOWED_ATTR = ["href", "target", "rel", "alt", "data-attachment-id"]

// 표시용에서만 추가되는 속성. viewUrl 주입 후 에디터에 넣을 때만 필요하다.
const DISPLAY_ONLY_ATTR = ["src"]

// data-*·aria-* 속성은 화이트리스트에 없는 한 전부 차단한다 — img 확장으로 넓어진 표면을 좁게 유지한다.
const BASE = { ALLOWED_TAGS, ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false }

/**
 * Tiptap 본문 HTML을 정화한다(저장·비교용, 정본). 서버가 저장 시 이미 정화하지만,
 * 프론트에서도 렌더 직전에 한 번 더 정화해 이중 방어를 유지한다.
 * 적용 지점은 editor.commands.setContent() 직전이다 — 이 앱에는
 * dangerouslySetInnerHTML을 쓰는 곳이 없다(CLAUDE.md 6장).
 * src를 허용하지 않는다 — 정본 HTML에는 표시전용 조회 URL이 남아서는 안 된다.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, { ...BASE, ALLOWED_ATTR })
}

/**
 * injectViewUrls로 src를 주입한 표시용 HTML을 에디터에 넣기 직전에만 쓴다.
 * src 프로토콜 화이트리스트는 DOMPurify 기본 ALLOWED_URI_REGEXP에 맡긴다
 * (javascript:/data:/blob: 이미 차단되므로 별도 설정하지 않는다).
 */
export function sanitizeHtmlForDisplay(html: string): string {
  return DOMPurify.sanitize(html, { ...BASE, ALLOWED_ATTR: [...ALLOWED_ATTR, ...DISPLAY_ONLY_ATTR] })
}
