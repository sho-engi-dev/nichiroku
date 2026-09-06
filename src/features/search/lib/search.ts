import dayjs from "dayjs"

import type { Report, Task } from "@/types"

export const SEARCH_MIN_LENGTH = 2
const DEFAULT_LIMIT = 5
const SNIPPET_LENGTH = 40

export type SearchHit = {
  kind: "task" | "report"
  id: string
  title: string
  snippet: string
  to: string
}

export type SearchResult = { tasks: SearchHit[]; reports: SearchHit[] }

const EMPTY_RESULT: SearchResult = { tasks: [], reports: [] }

// 全角・半角や大文字小文字の違いを吸収して比較する
export function normalizeForSearch(text: string): string {
  return text.normalize("NFKC").toLowerCase().trim()
}

function snippetAround(text: string, query: string): string {
  const flat = text.replace(/\s+/g, " ").trim()
  const index = normalizeForSearch(flat).indexOf(query)
  if (index < 0) return flat.slice(0, SNIPPET_LENGTH)
  const start = Math.max(0, index - 12)
  const piece = flat.slice(start, start + SNIPPET_LENGTH)
  return (start > 0 ? "…" : "") + piece + (start + SNIPPET_LENGTH < flat.length ? "…" : "")
}

export function searchAll(
  rawQuery: string,
  tasks: Task[],
  reports: Report[],
  limit: number = DEFAULT_LIMIT,
): SearchResult {
  const query = normalizeForSearch(rawQuery)
  if (query.length < SEARCH_MIN_LENGTH) return EMPTY_RESULT

  const taskHits: SearchHit[] = []
  for (const task of tasks) {
    if (taskHits.length >= limit) break
    const titleMatch = normalizeForSearch(task.title).includes(query)
    const descriptionMatch = normalizeForSearch(task.description).includes(query)
    if (!titleMatch && !descriptionMatch) continue
    taskHits.push({
      kind: "task",
      id: task.id,
      title: task.title,
      snippet: descriptionMatch && !titleMatch ? snippetAround(task.description, query) : "",
      to: `/tasks/${task.id}`,
    })
  }

  const reportHits: SearchHit[] = []
  for (const report of reports) {
    if (reportHits.length >= limit) break
    const date = dayjs(report.date)
    const dateLabels = [report.id, date.format("M月D日"), date.format("M/D")]
    const dateMatch = dateLabels.some((label) => normalizeForSearch(label).includes(query))
    const doneTitles = report.done.map((d) => d.title).join(" / ")
    const sectionTexts = report.sections.map((section) => section.text)
    const body = [report.note, report.tomorrow, report.doneNote, ...sectionTexts, doneTitles].find((text) =>
      normalizeForSearch(text).includes(query),
    )
    if (!dateMatch && body === undefined) continue
    reportHits.push({
      kind: "report",
      id: report.id,
      title: `${date.format("M月D日")}の日報`,
      snippet: body !== undefined ? snippetAround(body, query) : report.note.slice(0, SNIPPET_LENGTH),
      to: `/reports/${report.id}`,
    })
  }

  return { tasks: taskHits, reports: reportHits }
}
