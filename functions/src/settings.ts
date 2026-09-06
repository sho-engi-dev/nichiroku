// フロントエンド（src/types/index.ts / settingsConverter.ts）と同じ形。
// Functions は別パッケージなので、必要な部分だけを複製している。

export type ReminderSettings = {
  email: string
  timeZone: string
  reportReminderEnabled: boolean
  reportReminderTime: string
  dueReminderEnabled: boolean
  dueReminderTime: string
  habitNudgeEnabled: boolean
}

export type ReminderState = {
  reportSentFor: string | null
  dueSentFor: string | null
  habitNudgeSentFor: Record<string, string>
}

export const DEFAULT_TIME_ZONE = "Asia/Tokyo"

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  email: "",
  timeZone: "",
  reportReminderEnabled: true,
  reportReminderTime: "21:00",
  dueReminderEnabled: true,
  dueReminderTime: "18:00",
  habitNudgeEnabled: false,
}

export const EMPTY_REMINDER_STATE: ReminderState = {
  reportSentFor: null,
  dueSentFor: null,
  habitNudgeSentFor: {},
}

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

export function reminderSettingsFromData(raw: unknown): ReminderSettings {
  return withDefaults(DEFAULT_REMINDER_SETTINGS, raw)
}

export function reminderStateFromData(raw: unknown): ReminderState {
  const state = withDefaults(EMPTY_REMINDER_STATE, raw)
  if (typeof raw === "object" && raw !== null) {
    const sentFor = (raw as Record<string, unknown>).habitNudgeSentFor
    if (typeof sentFor === "object" && sentFor !== null) {
      state.habitNudgeSentFor = Object.fromEntries(
        Object.entries(sentFor as Record<string, unknown>).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    }
  }
  return state
}

export function hasAnyReminderEnabled(settings: ReminderSettings): boolean {
  return settings.reportReminderEnabled || settings.dueReminderEnabled || settings.habitNudgeEnabled
}
