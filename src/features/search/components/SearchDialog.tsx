import { Search } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useReports } from "@/features/reports/hooks/useReports"
import { SearchResults } from "@/features/search/components/SearchResults"
import { SEARCH_MIN_LENGTH, searchAll, type SearchHit } from "@/features/search/lib/search"
import { useTasks } from "@/features/tasks/hooks/useTasks"

type SearchDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// SP 用。上部バーの検索アイコンから開く
export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const navigate = useNavigate()
  const { data: tasks } = useTasks()
  const { data: reports } = useReports()
  const [query, setQuery] = useState("")

  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const result = useMemo(() => searchAll(query, tasks, reports), [query, tasks, reports])
  const isActive = query.trim().length >= SEARCH_MIN_LENGTH

  const select = (hit: SearchHit) => {
    onOpenChange(false)
    navigate(hit.to)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-6 translate-y-0 gap-3 rounded-[14px] p-4">
        <DialogTitle className="sr-only">タスク・日報を検索</DialogTitle>
        <div className="flex h-11 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-ring">
          <Search className="size-4 shrink-0 text-muted-foreground-soft" />
          <input
            value={query}
            autoFocus
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                const first = result.tasks[0] ?? result.reports[0]
                if (first) select(first)
              }
            }}
            placeholder="タスク・日報を検索…"
            aria-label="タスク・日報を検索"
            className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground-soft"
          />
        </div>
        {isActive ? (
          <div className="max-h-[60vh] overflow-y-auto">
            <SearchResults result={result} query={query.trim()} onSelect={select} />
          </div>
        ) : (
          <p className="px-1 text-xs text-muted-foreground-soft">2文字以上で検索します</p>
        )}
      </DialogContent>
    </Dialog>
  )
}
