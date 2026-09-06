import { useState } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import type { Subtask } from "@/types"

type SubtaskListProps = {
  subtasks: Subtask[]
  onChange: (subtasks: Subtask[]) => void
}

export function SubtaskList({ subtasks, onChange }: SubtaskListProps) {
  const [draft, setDraft] = useState("")
  const doneCount = subtasks.filter((s) => s.done).length

  const toggle = (id: string) => {
    onChange(subtasks.map((s) => (s.id === id ? { ...s, done: !s.done } : s)))
  }

  const add = () => {
    if (!draft.trim()) return
    onChange([...subtasks, { id: `sub-${Date.now()}`, title: draft.trim(), done: false }])
    setDraft("")
  }

  return (
    <div className="flex w-full flex-col gap-1">
      <p className="text-[13px] text-muted-foreground-soft">
        サブタスク（{doneCount}/{subtasks.length}）
      </p>
      {subtasks.map((subtask) => (
        <label key={subtask.id} className="flex items-center gap-2.5 py-1.5">
          <Checkbox checked={subtask.done} onCheckedChange={() => toggle(subtask.id)} />
          <span
            className={cn(
              "text-sm",
              subtask.done ? "text-muted-foreground-soft line-through" : "text-foreground",
            )}
          >
            {subtask.title}
          </span>
        </label>
      ))}
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault()
            add()
          }
        }}
        placeholder="＋ サブタスクを追加"
        className="bg-transparent py-1 text-[13px] text-primary-deep outline-none placeholder:text-primary-deep"
      />
    </div>
  )
}
