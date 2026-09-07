// 첨부 이미지 전용 Tiptap 노드. 기본 Image를 그대로 쓰지 않는 이유는 두 가지다.
// (1) 정본(저장) HTML에는 src가 없으므로(CLAUDE.md 6장), 기본 Image의 img[src] 매칭 규칙을
//     쓰면 재진입 시 노드 자체가 파싱되지 않아 이미지가 사라진다 — parseHTML을
//     img[data-attachment-id]로 오버라이드한다.
// (2) 기본 입력 규칙이 마크다운 ![alt](url)을 감지해 attachmentId 없는 이미지 노드를 만들어
//     버리므로(서식 무음 소실과 같은 함정) addInputRules를 빈 배열로 오버라이드한다.
import { mergeAttributes } from "@tiptap/core"
import Image from "@tiptap/extension-image"

export const AttachmentImage = Image.extend({
  name: "attachmentImage",

  addAttributes() {
    return {
      attachmentId: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute("data-attachment-id")
          return value ? Number(value) : null
        },
        renderHTML: (attributes) =>
          attributes.attachmentId ? { "data-attachment-id": String(attributes.attachmentId) } : {},
      },
      // 표시전용 — injectViewUrls가 렌더 직전에 주입한 값만 반영한다(정본에는 남지 않는다).
      src: {
        default: null,
        renderHTML: (attributes) => (attributes.src ? { src: attributes.src } : {}),
      },
      alt: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [{ tag: "img[data-attachment-id]" }]
  },

  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes)]
  },

  addInputRules() {
    return []
  },
})
