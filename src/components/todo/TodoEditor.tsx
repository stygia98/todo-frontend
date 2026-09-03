"use client"

// 본문 리치 텍스트 에디터. 툴바 10종(굵게/기울임/H2/H3/불릿목록/번호목록/링크/인라인코드/코드블록/인용)만
// 허용하고, StarterKit의 마크다운 입력 규칙 중 화이트리스트 밖 태그를 만드는 것들은 꺼둔다
// (strike/horizontalRule/underline — CLAUDE.md 8장). Link는 v3 StarterKit 내장을 그대로 쓴다.

import { useEffect, useState } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  SquareCode,
} from "lucide-react"
import { sanitizeHtml } from "@/lib/sanitize"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface TodoEditorProps {
  content: string
  onChange: (html: string) => void
  editable?: boolean
  /** 상위 <Label htmlFor>와 연결하기 위해 편집 가능한 DOM(ProseMirror)에 부여하는 id */
  editorId?: string
}

export function TodoEditor({ content, onChange, editable = true, editorId }: TodoEditorProps) {
  const [linkInputOpen, setLinkInputOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState("")

  const editor = useEditor({
    // Next.js SSR 대응 — 서버 첫 렌더와 클라이언트 마운트 직후 렌더가 달라
    // 하이드레이션이 깨지는 것을 막는다(Tiptap 공식 권장 옵션).
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] }, // h1, h4~h6 차단
        strike: false, // <s> 차단
        horizontalRule: false, // <hr> 차단
        underline: false, // <u> 차단 — Ctrl+U까지 함께 꺼진다
        link: {
          openOnClick: false,
          HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
          protocols: ["http", "https", "mailto"],
        },
      }),
    ],
    // 서버에서 받은 값도 신뢰하지 않고 에디터에 넣기 직전 한 번 더 정화한다(CLAUDE.md 6장 이중 방어).
    content: sanitizeHtml(content),
    editable,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        ...(editorId ? { id: editorId } : {}),
        class:
          "min-h-[200px] px-3 py-2 text-sm focus:outline-none [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[13px] [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-[13px] [&_pre_code]:bg-transparent [&_pre_code]:p-0",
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
            label="제목 2"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 />
          </ToolbarButton>
          <ToolbarButton
            label="제목 3"
            active={editor.isActive("heading", { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 />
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
          <ToolbarButton
            label="인용"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote />
          </ToolbarButton>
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
