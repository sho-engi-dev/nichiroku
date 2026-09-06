import { Pencil } from "lucide-react"
import { useState } from "react"

type EditableHeadingProps = {
  value: string
  /** 空で確定したときに戻す既定の見出し */
  fallback: string
  onSave: (value: string) => void
}

// 日報の見出し。クリックでその場で名前を変えられる（全日報に反映）
export function EditableHeading({ value, fallback, onSave }: EditableHeadingProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  const commit = () => {
    const next = draft.trim() || fallback
    if (next !== value) onSave(next)
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault()
            setIsEditing(false)
            return
          }
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return
          event.preventDefault()
          commit()
        }}
        maxLength={20}
        aria-label="見出しを編集"
        className="h-7 w-44 max-w-full rounded-md border border-input bg-background px-2 text-[15px] font-medium text-foreground outline-none focus-visible:border-ring"
      />
    )
  }

  return (
    <h2 className="text-[15px] font-medium text-foreground">
      <button
        type="button"
        onClick={() => {
          setDraft(value)
          setIsEditing(true)
        }}
        title="クリックで見出しを変更"
        className="group inline-flex items-center gap-1.5 rounded-sm text-left hover:text-primary-deep"
      >
        {value}
        <Pencil className="size-3 shrink-0 text-muted-foreground-soft opacity-70 transition-opacity group-hover:opacity-100" />
      </button>
    </h2>
  )
}
