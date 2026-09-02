import DOMPurify from "dompurify"

// 백엔드 HtmlSanitizer(Jsoup Safelist)와 완전히 동일한 태그·속성 집합이어야 한다(CLAUDE.md 6장).
// target·rel을 빠뜨리면 서버가 강제 주입한 rel="noopener noreferrer"가 렌더 단계에서 지워져
// tabnabbing 방어가 무효화된다.
const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "em",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "a",
  "code",
  "pre",
  "blockquote",
]

const ALLOWED_ATTR = ["href", "target", "rel"]

/**
 * Tiptap 본문 HTML을 정화한다. 서버가 저장 시 이미 정화하지만,
 * 프론트에서도 렌더 직전에 한 번 더 정화해 이중 방어를 유지한다.
 * 적용 지점은 editor.commands.setContent() 직전이다 — 이 앱에는
 * dangerouslySetInnerHTML을 쓰는 곳이 없다(CLAUDE.md 6장).
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR })
}
