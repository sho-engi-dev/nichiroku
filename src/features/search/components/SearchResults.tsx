import { CalendarDays, CheckSquare } from "lucide-react"

import type { SearchHit, SearchResult } from "@/features/search/lib/search"

type SearchResultsProps = {
  result: SearchResult
  query: string
  onSelect: (hit: SearchHit) => void
}

function HitRow({ hit, onSelect }: { hit: SearchHit; onSelect: (hit: SearchHit) => void }) {
  const Icon = hit.kind === "task" ? CheckSquare : CalendarDays
  return (
    <button
      type="button"
      // blur より先に選択させるため mousedown で処理する
      onMouseDown={(event) => {
        event.preventDefault()
        onSelect(hit)
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") onSelect(hit)
      }}
      className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-none"
    >
      <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm text-foreground">{hit.title}</span>
        {hit.snippet && (
          <span className="truncate text-xs text-muted-foreground-soft">{hit.snippet}</span>
        )}
      </span>
    </button>
  )
}

export function SearchResults({ result, query, onSelect }: SearchResultsProps) {
  const isEmpty = result.tasks.length === 0 && result.reports.length === 0

  if (isEmpty) {
    return (
      <p className="px-2.5 py-3 text-sm text-muted-foreground-soft">
        「{query}」に一致するタスク・日報はありません。
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {result.tasks.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <p className="px-2.5 pt-1 text-[11px] tracking-[1px] text-muted-foreground-soft">タスク</p>
          {result.tasks.map((hit) => (
            <HitRow key={hit.id} hit={hit} onSelect={onSelect} />
          ))}
        </div>
      )}
      {result.reports.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <p className="px-2.5 pt-1 text-[11px] tracking-[1px] text-muted-foreground-soft">日報</p>
          {result.reports.map((hit) => (
            <HitRow key={hit.id} hit={hit} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  )
}
