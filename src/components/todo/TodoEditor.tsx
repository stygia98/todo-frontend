"use client"

// 본문 리치 텍스트 에디터. 툴바 8종(굵게/기울임/불릿목록/번호목록/링크/인라인코드/코드블록/이미지)만
// 허용하고, StarterKit의 마크다운 입력 규칙 중 화이트리스트 밖 태그를 만드는 것들은 꺼둔다
// (heading/blockquote/strike/horizontalRule/underline — CLAUDE.md 8장). Link는 v3 StarterKit 내장을 그대로 쓴다.
//
// 이미지는 툴바 버튼·클립보드 붙여넣기·드래그 앤 드롭 세 경로로 시작되며 모두 handleImageFile로
// 모인다. 정본 HTML에는 src가 없으므로(CLAUDE.md 6장) AttachmentImage 커스텀 노드로 blob 미리보기
// → 실제 viewUrl 교체를 수행한다.

import { useEffect, useRef, useState } from "react"
import type { ChangeEvent } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import type { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import { toast } from "sonner"
import {
  Bold,
  Code,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  SquareCode,
} from "lucide-react"
import { sanitizeHtmlForDisplay } from "@/lib/sanitize"
import { getErrorMessage } from "@/lib/errorMessages"
import { AttachmentImage } from "@/components/todo/AttachmentImage"
import { AttachmentUploadError, useAttachmentUpload } from "@/hooks/useAttachmentUpload"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

// 백엔드 app.upload.allowed-content-types(application.yml)와 맞춘다.
const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/gif,image/webp"

interface TodoEditorProps {
  content: string
  onChange: (html: string) => void
  editable?: boolean
  /** 상위 <Label htmlFor>와 연결하기 위해 편집 가능한 DOM(ProseMirror)에 부여하는 id */
  editorId?: string
  /** 이미지 업로드가 하나라도 진행 중이면 true. 상위(TodoForm)가 저장 버튼 비활성화 등에 쓴다. */
  onUploadingChange?: (uploading: boolean) => void
}

/**
 * ProseMirror 문서를 순회해 attachmentId로 이미지 노드의 현재 위치를 찾는다. 삽입 시점의
 * position을 캐싱해 재사용하지 않는 이유는, 비동기 업로드가 끝나기 전에 사용자가 다른
 * 편집(텍스트 삽입/삭제)을 하면 캐싱된 position이 실제 위치와 어긋나기 때문이다.
 */
function findImagePos(editor: Editor, attachmentId: number): number | null {
  let pos: number | null = null
  editor.state.doc.descendants((node, nodePos) => {
    if (node.type.name === "attachmentImage" && node.attrs.attachmentId === attachmentId) {
      pos = nodePos
    }
  })
  return pos
}

// 포커스를 옮기지 않고(사용자가 다른 곳을 편집 중일 수 있다) 백그라운드에서 속성만 갱신한다.
function setImageAttr(editor: Editor, pos: number, attr: string, value: unknown) {
  editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, attr, value))
}

function removeImageNode(editor: Editor, pos: number) {
  const node = editor.state.doc.nodeAt(pos)
  if (!node) return
  editor.view.dispatch(editor.state.tr.delete(pos, pos + node.nodeSize))
}

export function TodoEditor({
  content,
  onChange,
  editable = true,
  editorId,
  onUploadingChange,
}: TodoEditorProps) {
  const [linkInputOpen, setLinkInputOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { upload } = useAttachmentUpload()

  // 동시에 여러 장을 붙여넣으면 임시 노드가 여러 개 생긴다. 이들을 구분할 키가 필요한데,
  // 서버 attachmentId(양수)와 절대 겹치지 않는 음수를 노드마다 발급해 findImagePos가
  // 정확히 하나의 노드만 가리키도록 한다.
  const nextClientIdRef = useRef(-1)
  const uploadingCountRef = useRef(0)

  function setUploading(delta: number) {
    uploadingCountRef.current += delta
    onUploadingChange?.(uploadingCountRef.current > 0)
  }

  function handleImageFile(file: File) {
    if (!editor) return

    const clientId = nextClientIdRef.current--
    let currentId = clientId
    const tempSrc = URL.createObjectURL(file)

    // insertContent(내부적으로 insertContentAt({from: selection.from, to: selection.to}))는
    // 현재 선택 범위를 통째로 갈아치운다. 방금 넣은 이미지는 삽입 직후 NodeSelection으로 남으므로,
    // 그 상태에서 곧바로 두 번째 이미지를 붙여넣으면 새 이미지가 아니라 "선택된 이전 이미지"가
    // 대체돼 사라진다. selection.to(선택 끝 지점)에 삽입해 항상 추가되도록 한다.
    editor
      .chain()
      .focus()
      .insertContentAt(editor.state.selection.to, {
        type: "attachmentImage",
        attrs: { attachmentId: clientId, src: tempSrc, alt: file.name },
      })
      .run()

    setUploading(1)

    upload(file, (attachmentId) => {
      // presign 직후, 업로드가 끝나기 전에 attachmentId를 먼저 노드에 기록한다 — 그래야
      // 업로드 도중 사용자가 저장을 눌러도 본문에 attachmentId가 이미 박혀 있다.
      const pos = findImagePos(editor, currentId)
      if (pos !== null) setImageAttr(editor, pos, "attachmentId", attachmentId)
      currentId = attachmentId
    })
      .then(({ viewUrl }) => {
        const pos = findImagePos(editor, currentId)
        if (pos !== null) setImageAttr(editor, pos, "src", viewUrl)
      })
      .catch((error: unknown) => {
        const pos = findImagePos(editor, currentId)
        if (pos !== null) removeImageNode(editor, pos)
        // 화면 문구는 항상 getErrorMessage 하나만 거친다(lib/errorMessages.ts 참조) — 원본
        // 에러(AttachmentUploadError.cause)를 풀어서 넘겨야 서버가 보낸 첨부 관련 코드
        // (FILE_TOO_LARGE 등)가 매핑 표를 그대로 탄다.
        const message = getErrorMessage(
          error instanceof AttachmentUploadError ? error.cause : error
        )
        toast.error(message)
      })
      .finally(() => {
        URL.revokeObjectURL(tempSrc)
        setUploading(-1)
      })
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    Array.from(event.target.files ?? []).forEach(handleImageFile)
    event.target.value = ""
  }

  const editor = useEditor({
    // Next.js SSR 대응 — 서버 첫 렌더와 클라이언트 마운트 직후 렌더가 달라
    // 하이드레이션이 깨지는 것을 막는다(Tiptap 공식 권장 옵션).
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false, // 제목 전체 차단 — H2·H3 서식 제거
        blockquote: false, // <blockquote> 차단 — 인용 서식 제거
        strike: false, // <s> 차단
        horizontalRule: false, // <hr> 차단
        underline: false, // <u> 차단 — Ctrl+U까지 함께 꺼진다
        link: {
          openOnClick: false,
          HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
          protocols: ["http", "https", "mailto"],
        },
      }),
      AttachmentImage,
    ],
    // 서버에서 받은 값도 신뢰하지 않고 에디터에 넣기 직전 한 번 더 정화한다(CLAUDE.md 6장 이중 방어).
    // sanitizeHtmlForDisplay를 쓴다 — 표시 지점이므로 src가 살아있어야 한다. 저장·비교용
    // sanitizeHtml을 쓰면 TodoForm이 injectViewUrls로 주입한 src가 여기서 다시 벗겨진다.
    content: sanitizeHtmlForDisplay(content),
    editable,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        ...(editorId ? { id: editorId } : {}),
        class:
          "min-h-[200px] px-3 py-2 text-sm focus:outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-primary [&_a]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[13px] [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-[13px] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_img]:max-w-full [&_img]:rounded-md",
      },
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
          file.type.startsWith("image/")
        )
        if (files.length === 0) return false
        event.preventDefault()
        files.forEach(handleImageFile)
        return true
      },
      handleDrop: (_view, event) => {
        const files = Array.from(event.dataTransfer?.files ?? []).filter((file) =>
          file.type.startsWith("image/")
        )
        if (files.length === 0) return false
        event.preventDefault()
        files.forEach(handleImageFile)
        return true
      },
    },
  })

  // 마운트 직후, Tiptap이 정규화(HTML 재작성)를 마친 content를 상위에 한 번 올려보낸다.
  // onUpdate는 사용자가 실제로 편집해야만 발생하므로, 이 시점이 아니면 상위(TodoForm)가
  // "정규화된 초기값"을 얻을 방법이 없어 dirty 판정의 초기 스냅샷을 잡을 수 없다(CLAUDE.md 3장).
  useEffect(() => {
    if (!editor) return
    onChange(editor.getHTML())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor])

  if (!editor) return null

  function toggleLink() {
    if (!editor) return
    if (editor.isActive("link")) {
      editor.chain().focus().unsetLink().run()
      return
    }
    setLinkUrl("")
    setLinkInputOpen(true)
  }

  function applyLink() {
    if (!editor) return
    if (linkUrl) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: linkUrl }).run()
    }
    setLinkInputOpen(false)
    setLinkUrl("")
  }

  return (
    <div className="rounded-lg border border-input">
      {editable && (
        <div className="flex flex-wrap items-center gap-1 border-b border-border p-1.5">
          <ToolbarButton
            label="굵게"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold />
          </ToolbarButton>
          <ToolbarButton
            label="기울임"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic />
          </ToolbarButton>
          <ToolbarButton
            label="불릿 목록"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List />
          </ToolbarButton>
          <ToolbarButton
            label="번호 목록"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered />
          </ToolbarButton>
          <ToolbarButton label="링크" active={editor.isActive("link")} onClick={toggleLink}>
            <LinkIcon />
          </ToolbarButton>
          <ToolbarButton
            label="인라인 코드"
            active={editor.isActive("code")}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code />
          </ToolbarButton>
          <ToolbarButton
            label="코드 블록"
            active={editor.isActive("codeBlock")}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <SquareCode />
          </ToolbarButton>
          <ToolbarButton label="이미지" active={false} onClick={() => fileInputRef.current?.click()}>
            <ImageIcon />
          </ToolbarButton>
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            multiple
            hidden
            onChange={handleFileInputChange}
          />
        </div>
      )}

      {linkInputOpen && (
        <div className="flex items-center gap-2 border-b border-border p-2">
          <Input
            type="url"
            placeholder="https://example.com"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                applyLink()
              }
            }}
            autoFocus
            className="h-8"
          />
          <Button type="button" size="sm" onClick={applyLink}>
            적용
          </Button>
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  )
}

interface ToolbarButtonProps {
  label: string
  active: boolean
  onClick: () => void
  children: React.ReactNode
}

function ToolbarButton({ label, active, onClick, children }: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={active}
      // 버튼이 브라우저 포커스를 가져가면 에디터의 selection이 사라져, 클릭 직후 이어지는
      // 타이핑이 엉뚱한 곳(또는 방금까지 선택돼 있던 텍스트를 지우는 방향)으로 들어간다.
      // mousedown 시점에 기본 동작(포커스 이동)을 막아 에디터 focus·selection을 그대로 둔다.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(active && "bg-accent text-accent-foreground")}
    >
      {children}
    </Button>
  )
}
