import type { DocumentData } from "firebase/firestore"

import { BUILT_IN_SECTIONS } from "@/features/reports/lib/templateSections"
import { toDateOrNull, toTimestamp } from "@/lib/timestamp"
import type {
  DisplayPreferences,
  ReminderSettings,
  ReportTemplate,
  TemplateSection,
  TemplateSectionKind,
  Theme,
  UserSettings,
  WeekStart,
} from "@/types"

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  email: "",
  timeZone: "",
  reportReminderEnabled: true,
  reportReminderTime: "21:00",
  dueReminderEnabled: true,
  dueReminderTime: "18:00",
  habitNudgeEnabled: false,
}

export const DEFAULT_DISPLAY_PREFERENCES: DisplayPreferences = {
  theme: "light",
  weekStart: "monday",
}

export const DEFAULT_REPORT_TEMPLATE: ReportTemplate = {
  doneLabel: "やったこと",
  sections: [BUILT_IN_SECTIONS.tomorrow, BUILT_IN_SECTIONS.note],
}

export const DEFAULT_SETTINGS: UserSettings = {
  notifications: DEFAULT_REMINDER_SETTINGS,
  display: DEFAULT_DISPLAY_PREFERENCES,
  template: DEFAULT_REPORT_TEMPLATE,
  updatedAt: null,
}

export type SettingsPatch = {
  notifications?: Partial<ReminderSettings>
  display?: Partial<DisplayPreferences>
  template?: Partial<ReportTemplate>
}

const THEMES: readonly Theme[] = ["light", "dark"]
const WEEK_STARTS: readonly WeekStart[] = ["monday", "sunday"]
const SECTION_KINDS: readonly TemplateSectionKind[] = ["tomorrow", "note", "custom"]

const asString = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback

function sectionFromData(raw: unknown): TemplateSection | null {
  if (typeof raw !== "object" || raw === null) return null
  const source = raw as Record<string, unknown>
  const id = asString(source.id)
  if (!id) return null
  const kind = SECTION_KINDS.find((k) => k === source.kind) ?? "custom"
  const builtIn = kind === "custom" ? null : BUILT_IN_SECTIONS[kind]
  return {
    id,
    kind,
    label: asString(source.label) || builtIn?.label || "セクション",
    defaultText: asString(source.defaultText),
  }
}

// テンプレート。旧形式（tomorrowLabel 等の固定フィールド）は sections に移行して読む
function templateFromData(raw: unknown): ReportTemplate {
  if (typeof raw !== "object" || raw === null) {
    return { ...DEFAULT_REPORT_TEMPLATE, sections: [...DEFAULT_REPORT_TEMPLATE.sections] }
  }
  const source = raw as Record<string, unknown>
  const doneLabel = asString(source.doneLabel) || DEFAULT_REPORT_TEMPLATE.doneLabel

  if (Array.isArray(source.sections)) {
    const seenKinds = new Set<TemplateSectionKind>()
    const sections: TemplateSection[] = []
    for (const item of source.sections) {
      const section = sectionFromData(item)
      if (!section) continue
      if (section.kind !== "custom") {
        if (seenKinds.has(section.kind)) continue
        seenKinds.add(section.kind)
      }
      sections.push(section)
    }
    return { doneLabel, sections }
  }

  return {
    doneLabel,
    sections: [
      {
        ...BUILT_IN_SECTIONS.tomorrow,
        label: asString(source.tomorrowLabel) || BUILT_IN_SECTIONS.tomorrow.label,
        defaultText: asString(source.tomorrowDefault),
      },
      {
        ...BUILT_IN_SECTIONS.note,
        label: asString(source.noteLabel) || BUILT_IN_SECTIONS.note.label,
        defaultText: asString(source.noteDefault),
      },
    ],
  }
}

// 既定値と同じ型の値だけを採用する（欠けている・型が違うフィールドは既定値のまま）
function withDefaults<T extends object>(defaults: T, raw: unknown): T {
  const result = { ...defaults }
  if (typeof raw !== "object" || raw === null) return result
  const source = raw as Record<string, unknown>
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = source[String(key)]
    if (value !== undefined && typeof value === typeof defaults[key]) {
      result[key] = value as T[keyof T]
    }
  }
  return result
}

export function settingsFromFirestore(raw: DocumentData | undefined): UserSettings {
  const display = withDefaults(DEFAULT_DISPLAY_PREFERENCES, raw?.display)
  if (!THEMES.includes(display.theme)) display.theme = DEFAULT_DISPLAY_PREFERENCES.theme
  if (!WEEK_STARTS.includes(display.weekStart)) display.weekStart = DEFAULT_DISPLAY_PREFERENCES.weekStart

  return {
    notifications: withDefaults(DEFAULT_REMINDER_SETTINGS, raw?.notifications),
    display,
    template: templateFromData(raw?.template),
    updatedAt: toDateOrNull(raw?.updatedAt),
  }
}

// setDoc(..., { merge: true }) で使う。ネストしたマップは深くマージされる
export function settingsToFirestore(patch: SettingsPatch): DocumentData {
  return { ...patch, updatedAt: toTimestamp(new Date()) }
}
