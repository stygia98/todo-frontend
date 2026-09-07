// Tiptap 본문 HTML의 표시전용 속성과 정본(저장·비교용) 속성을 서로 변환한다.
// DOMParser를 쓰므로 브라우저 환경('use client' 컴포넌트)에서만 호출한다.

/**
 * 표시용 HTML(src 포함)을 정본으로 되돌린다. img의 src와 data-upload-state(업로드 중 표시용
 * 상태 속성)를 제거해, 서버에 저장하거나 dirty 판정 시 비교할 수 있는 형태로 만든다.
 */
export function toCanonicalHtml(html: string): string {
  if (!html.includes("<img")) return html

  const doc = new DOMParser().parseFromString(html, "text/html")
  doc.querySelectorAll("img").forEach((img) => {
    img.removeAttribute("src")
    img.removeAttribute("data-upload-state")
  })
  return doc.body.innerHTML
}

/**
 * 정본 HTML의 img[data-attachment-id]에 서버가 발급한 viewUrl을 src로 주입한다.
 * 대응하는 URL이 없는 노드(삭제되었거나 조회 실패한 첨부)는 제거한다.
 */
export function injectViewUrls(html: string, urls: Map<number, string>): string {
  if (!html.includes("<img")) return html

  const doc = new DOMParser().parseFromString(html, "text/html")
  doc.querySelectorAll("img[data-attachment-id]").forEach((img) => {
    const attachmentId = Number(img.getAttribute("data-attachment-id"))
    const url = urls.get(attachmentId)
    if (url) {
      img.setAttribute("src", url)
    } else {
      img.remove()
    }
  })
  return doc.body.innerHTML
}
