import type {
  Report,
  ReportSection,
  ReportTemplate,
  TemplateSection,
  TemplateSectionKind,
} from "@/types"

export const SECTION_LABEL_MAX_LENGTH = 20

// 「やったこと」の追記欄を texts の中で表す予約 id（テンプレートのセクション id とは衝突しない）
export const DONE_NOTE_ID = "done"

export const BUILT_IN_SECTIONS: Record<"tomorrow" | "note", TemplateSection> = {
  tomorrow: { id: "tomorrow", kind: "tomorrow", label: "明日やること", defaultText: "" },
  note: { id: "note", kind: "note", label: "所感", defaultText: "" },
}

export function createSectionId(): string {
  return `sec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function findSectionByKind(
  template: ReportTemplate,
  kind: Exclude<TemplateSectionKind, "custom">,
): TemplateSection | undefined {
  return template.sections.find((section) => section.kind === kind)
}

// ---- テンプレートの編集（純粋関数。呼び出し側が結果を保存する） ----

export function addSection(template: ReportTemplate, section: TemplateSection): ReportTemplate {
  if (section.kind !== "custom" && findSectionByKind(template, section.kind)) return template
  return { ...template, sections: [...template.sections, section] }
}

export function updateSection(
  template: ReportTemplate,
  id: string,
  patch: Partial<Pick<TemplateSection, "label" | "defaultText">>,
): ReportTemplate {
  return {
    ...template,
    sections: template.sections.map((section) =>
      section.id === id ? { ...section, ...patch } : section,
    ),
  }
}

export function removeSection(template: ReportTemplate, id: string): ReportTemplate {
  return { ...template, sections: template.sections.filter((section) => section.id !== id) }
}

export function moveSection(template: ReportTemplate, id: string, direction: -1 | 1): ReportTemplate {
  const index = template.sections.findIndex((section) => section.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= template.sections.length) return template
  const sections = [...template.sections]
  ;[sections[index], sections[target]] = [sections[target], sections[index]]
  return { ...template, sections }
}

// ---- 日報とセクションの対応づけ ----

// 新しい下書きの初期値（初期テキストを入れる）
export function initialReportTexts(
  template: ReportTemplate,
): Pick<Report, "tomorrow" | "note" | "sections"> {
  return {
    tomorrow: findSectionByKind(template, "tomorrow")?.defaultText ?? "",
    note: findSectionByKind(template, "note")?.defaultText ?? "",
    sections: template.sections
      .filter((section) => section.kind === "custom")
      .map((section) => ({ id: section.id, label: section.label, text: section.defaultText })),
  }
}

function textOf(report: Report, section: Pick<TemplateSection, "id" | "kind">): string {
  if (section.kind === "tomorrow") return report.tomorrow
  if (section.kind === "note") return report.note
  return report.sections.find((stored) => stored.id === section.id)?.text ?? ""
}

// 編集用: 「やったこと」の追記とテンプレートの各セクションの本文（id → text）
export function textsFromReport(report: Report, template: ReportTemplate): Record<string, string> {
  return {
    [DONE_NOTE_ID]: report.doneNote,
    ...Object.fromEntries(template.sections.map((section) => [section.id, textOf(report, section)])),
  }
}

export function areTextsEqual(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of keys) if ((a[key] ?? "") !== (b[key] ?? "")) return false
  return true
}

// 保存用: 本文を Report のフィールドへ戻す。テンプレートから消えたセクションの本文は残す
export function reportPatchFromTexts(
  texts: Record<string, string>,
  report: Report,
  template: ReportTemplate,
): Partial<Report> {
  const patch: Partial<Report> = { doneNote: texts[DONE_NOTE_ID] ?? report.doneNote }
  const stored: ReportSection[] = report.sections.map((section) => ({ ...section }))
  for (const section of template.sections) {
    const text = texts[section.id] ?? ""
    if (section.kind === "tomorrow") {
      patch.tomorrow = text
    } else if (section.kind === "note") {
      patch.note = text
    } else {
      const existing = stored.find((item) => item.id === section.id)
      if (existing) {
        existing.text = text
        existing.label = section.label
      } else {
        stored.push({ id: section.id, label: section.label, text })
      }
    }
  }
  patch.sections = stored
  return patch
}

export type DisplaySection = {
  id: string
  kind: TemplateSectionKind
  label: string
  text: string
}

// 提出済みの表示用: テンプレートの並びに従いつつ、テンプレートから消えていても本文があれば表示する
export function sectionsForDisplay(report: Report, template: ReportTemplate): DisplaySection[] {
  const result: DisplaySection[] = template.sections.map((section) => ({
    id: section.id,
    kind: section.kind,
    label: section.label,
    text: textOf(report, section),
  }))
  const shown = new Set(result.map((section) => section.id))

  if (!findSectionByKind(template, "tomorrow") && report.tomorrow.trim()) {
    result.push({ ...BUILT_IN_SECTIONS.tomorrow, text: report.tomorrow })
  }
  if (!findSectionByKind(template, "note") && report.note.trim()) {
    result.push({ ...BUILT_IN_SECTIONS.note, text: report.note })
  }
  for (const stored of report.sections) {
    if (!shown.has(stored.id) && stored.text.trim()) {
      result.push({ id: stored.id, kind: "custom", label: stored.label, text: stored.text })
    }
  }
  return result
}
