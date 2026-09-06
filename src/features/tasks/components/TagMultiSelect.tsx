import { Check, ChevronDown, Plus, Search } from "lucide-react"
import { useState } from "react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { TagChip } from "@/features/tasks/components/TagChip"
import {
  TAG_NAME_MAX_LENGTH,
  findTagByName,
  isValidTagName,
  normalizeTagName,
} from "@/features/tasks/lib/tagName"
import { cn } from "@/lib/utils"
import type { Tag } from "@/types"

type TagMultiSelectProps = {
  tags: Tag[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
  /** 新しいタグを作りIDを返す。省略すると「新しいタグを追加」は出ない */
  onCreateTag?: (name: string) => string | null
}

const INPUT_CLASS =
  "h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none placeholder:text-muted-foreground-soft focus-visible:border-ring"

// タグの複数選択。上段の検索欄は絞り込み専用、下段の「新しいタグを追加」で作成して選択する
export function TagMultiSelect({ tags, selectedIds, onChange, onCreateTag }: TagMultiSelectProps) {
  const [query, setQuery] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  const [newName, setNewName] = useState("")

  const key = normalizeTagName(query)
  const filtered = key ? tags.filter((tag) => normalizeTagName(tag.name).includes(key)) : tags

  const trimmedNewName = newName.trim()
  const duplicate = findTagByName(tags, trimmedNewName)
  const isTooLong = trimmedNewName.length > TAG_NAME_MAX_LENGTH
  const canSubmit = trimmedNewName.length > 0 && !isTooLong

  const toggle = (id: string) => {
    onChange(selectedIds.includes(id) ? selectedIds.filter((i) => i !== id) : [...selectedIds, id])
  }

  const select = (id: string) => {
    if (!selectedIds.includes(id)) onChange([...selectedIds, id])
  }

  const resetAddForm = () => {
    setIsAdding(false)
    setNewName("")
  }

  // 同名があれば作らずにそれを選ぶ
  const submitNewTag = () => {
    if (!onCreateTag || !canSubmit) return
    if (duplicate) {
      select(duplicate.id)
      resetAddForm()
      return
    }
    if (!isValidTagName(trimmedNewName)) return
    const id = onCreateTag(trimmedNewName)
    if (id) select(id)
    resetAddForm()
  }

  const addHint = isTooLong
    ? `${TAG_NAME_MAX_LENGTH}文字以内で入力してください`
    : duplicate
      ? `「${duplicate.name}」はすでにあるので、それを選択します`
      : null

  return (
    <Popover
      onOpenChange={(open) => {
        if (!open) {
          setQuery("")
          resetAddForm()
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-md border border-input bg-card px-3 py-2 text-left"
        >
          <div className="flex flex-1 flex-wrap gap-1.5">
            {selectedIds.length === 0 ? (
              <span className="text-xs text-muted-foreground-soft">タグを選択</span>
            ) : (
              selectedIds.map((id) => {
                const tag = tags.find((t) => t.id === id)
                return tag ? <TagChip key={id} label={tag.name} /> : null
              })
            )}
          </div>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground-soft" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-1.5" align="start">
        <div className="flex flex-col gap-1">
          {tags.length > 0 && (
            <div className="flex h-8 items-center gap-1.5 rounded-md border border-input bg-background px-2 focus-within:border-ring">
              <Search className="size-3.5 shrink-0 text-muted-foreground-soft" />
              <input
                value={query}
                autoFocus={!isAdding}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  // 検索欄は絞り込み専用。Enter では何もしない
                  if (event.key === "Enter") event.preventDefault()
                }}
                placeholder="タグを検索…"
                aria-label="タグを検索"
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground-soft"
              />
            </div>
          )}

          <div className="flex max-h-56 flex-col gap-0.5 overflow-y-auto">
            {filtered.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggle(tag.id)}
                className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-accent-soft"
              >
                <span className="min-w-0 truncate">{tag.name}</span>
                {selectedIds.includes(tag.id) && <Check className="size-3.5 shrink-0 text-primary" />}
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="px-2 py-1.5 text-xs text-muted-foreground-soft">
                {tags.length === 0 ? "タグはまだありません" : "一致するタグがありません"}
              </p>
            )}
          </div>

          {onCreateTag && (
            <div className="border-t border-border pt-1">
              {isAdding ? (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5">
                    <input
                      value={newName}
                      autoFocus
                      onChange={(event) => setNewName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.preventDefault()
                          resetAddForm()
                          return
                        }
                        if (event.key !== "Enter" || event.nativeEvent.isComposing) return
                        event.preventDefault()
                        submitNewTag()
                      }}
                      placeholder="新しいタグ名"
                      aria-label="新しいタグ名"
                      className={cn(INPUT_CLASS, isTooLong && "border-destructive")}
                    />
                    <button
                      type="button"
                      onClick={submitNewTag}
                      disabled={!canSubmit}
                      className="h-8 shrink-0 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                    >
                      追加
                    </button>
                  </div>
                  {addHint && (
                    <p className={cn("px-0.5 text-[11px]", isTooLong ? "text-destructive" : "text-muted-foreground-soft")}>
                      {addHint}
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAdding(true)}
                  className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm text-primary-deep hover:bg-accent-soft"
                >
                  <Plus className="size-3.5 shrink-0" />
                  新しいタグを追加
                </button>
              )}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
