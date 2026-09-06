import { Plus } from "lucide-react"
import { useState } from "react"

import { useMediaQuery } from "@/hooks/useMediaQuery"

import type { NewTaskInput } from "@/features/tasks/hooks/useTasks"
import { useQuickAddParser } from "@/features/tasks/hooks/useQuickAddParser"
import { formatDueDate } from "@/features/tasks/lib/formatters"
import { findTagByName } from "@/features/tasks/lib/tagName"
import { cn } from "@/lib/utils"
import type { Tag } from "@/types"

const PRIORITY_LABEL = { high: "高", medium: "中", low: "低" } as const

type TaskQuickAddProps = {
  tags: Tag[]
  onAdd: (input: NewTaskInput) => void
  /** 未知の `#タグ名` を作成してIDを返す（作成できなければ null） */
  onCreateTag: (name: string) => string | null
  /** 日付の指定が無いときの期限（ダッシュボードでは「今日」） */
  defaultDueDate?: Date | null
  placeholder?: string
  className?: string
}

function PreviewChip({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px]",
        muted ? "border border-input text-muted-foreground-soft" : "bg-accent-soft text-primary-deep",
      )}
    >
      <span className="text-muted-foreground-soft">{label}</span>
      {value}
    </span>
  )
}

// 1行入力＋Enterで連続追加。今日/明日/来週/M/D → 期限、#タグ → タグ、!高/!中/!低 → 優先度
export function TaskQuickAdd({
  tags,
  onAdd,
  onCreateTag,
  defaultDueDate = null,
  placeholder,
  className,
}: TaskQuickAddProps) {
  const [value, setValue] = useState("")
  const parsed = useQuickAddParser(value)
  const showPreview = value.trim().length > 0
  const isDesktop = useMediaQuery("(min-width: 768px)")
  const dueDate = parsed.dueDate ?? defaultDueDate
  const dueLabel = parsed.dueLabel ?? (defaultDueDate ? formatDueDate(defaultDueDate).label : null)
  const defaultPlaceholder = isDesktop
    ? "例：明日 提案資料をつくる #仕事 !高　→ Enterで追加"
    : "例：明日 提案資料 #仕事 !高"

  const submit = () => {
    if (!parsed.title) return
    const tagIds = parsed.tagNames
      .map((name) => findTagByName(tags, name)?.id ?? onCreateTag(name))
      .filter((id): id is string => id !== null)
    onAdd({
      title: parsed.title,
      dueDate,
      priority: parsed.priority,
      tags: tagIds,
    })
    setValue("")
  }

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex h-11 w-full items-center gap-2.5 rounded-md border border-input bg-card px-3.5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)] focus-within:border-ring">
        <Plus className="size-4 shrink-0 text-primary" />
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            // 日本語入力の変換確定 Enter では追加しない
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return
            event.preventDefault()
            submit()
          }}
          placeholder={placeholder ?? defaultPlaceholder}
          aria-label="タスクをすばやく追加"
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground-soft"
        />
        {showPreview && (
          <button
            type="button"
            onClick={submit}
            disabled={!parsed.title}
            className="shrink-0 rounded-[6px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            追加
          </button>
        )}
      </div>
      {showPreview ? (
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          <PreviewChip label="期限" value={dueLabel ?? "なし"} muted={dueLabel === null} />
          {parsed.tagNames.map((name) => {
            const exists = findTagByName(tags, name) !== undefined
            return <PreviewChip key={name} label="#" value={exists ? name : `${name}（新規）`} />
          })}
          {parsed.priority && <PreviewChip label="優先度" value={PRIORITY_LABEL[parsed.priority]} />}
          {!parsed.title && <span className="text-[11px] text-stamp">タイトルを入力してください</span>}
        </div>
      ) : (
        <p className="px-1 text-[11px] text-muted-foreground-soft">
          <span className="md:hidden">今日／明日／9/20 → 期限 ・ #タグ ・ !高／!中／!低</span>
          <span className="hidden md:inline">
            今日／明日／来週／9/20 → 期限 ・ #タグ名 → タグ ・ !高 !中 !低 → 優先度
          </span>
        </p>
      )}
    </div>
  )
}
