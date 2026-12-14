export type TimerLog = {
  startedAt: Date
  endedAt: Date | null
  durationMs: number | null
}

export type TaskStatus = "todo" | "in_progress" | "done"

export type Priority = "high" | "medium" | "low"

export type Subtask = {
  id: string
  title: string
  done: boolean
}

export type RecurrenceRule = {
  frequency: "daily" | "weekly" | "monthly"
  daysOfWeek: number[] | null
}

export type Task = {
  id: string
  title: string
  description: string
  status: TaskStatus
  dueDate: Date | null
  completedAt: Date | null
  timerLogs: TimerLog[]
  priority: Priority | null
  tags: string[]
  subtasks: Subtask[]
  recurrence: RecurrenceRule | null
  createdAt: Date
  updatedAt: Date
}

export type DoneTaskSnapshot = {
  taskId: string
  title: string
  completedAt: Date
  totalDurationMs: number | null
  included: boolean
}

export type ReportStatus = "draft" | "submitted"

// テンプレートで追加した自由セクションの本文。見出しも一緒に保存し、あとでテンプレートから
// 消しても日報側の内容は残る
export type ReportSection = {
  id: string
  label: string
  text: string
}

export type Report = {
  id: string
  date: Date
  status: ReportStatus
  done: DoneTaskSnapshot[]
  /** 「やったこと」の手入力の追記（タスクにしていない作業など） */
  doneNote: string
  tomorrow: string
  note: string
  sections: ReportSection[]
  submittedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export type Tag = {
  id: string
  name: string
  color: string | null
}

// 習慣（daily の繰り返しタスク）の直近7日の実施記録。古い→新しい順で最後が今日
export type HabitStreakInfo = {
  taskId: string
  last7Days: boolean[]
  streakLabel: string
}

export type Theme = "light" | "dark"

export type WeekStart = "monday" | "sunday"

// 通知・リマインド（メール）。時刻は "HH:mm"、タイムゾーンは IANA 名（ブラウザから保存）
export type ReminderSettings = {
  email: string
  timeZone: string
  reportReminderEnabled: boolean
  reportReminderTime: string
  dueReminderEnabled: boolean
  dueReminderTime: string
  habitNudgeEnabled: boolean
}

export type DisplayPreferences = {
  theme: Theme
  weekStart: WeekStart
}

// 日報テンプレートのセクション。tomorrow（持ち越し機能つき）と note（一覧の抜粋・検索対象）は
// 組み込みで、それぞれ最大1つ。custom は自由に増減できる
export type TemplateSectionKind = "tomorrow" | "note" | "custom"

export type TemplateSection = {
  id: string
  kind: TemplateSectionKind
  label: string
  defaultText: string
}

// 日報テンプレート。「やったこと」は固定（見出し名だけ変更可）、それ以外はセクションとして増減できる。
// 見出しは全日報に反映、初期テキストは新しく作る日報にだけ入る
export type ReportTemplate = {
  doneLabel: string
  sections: TemplateSection[]
}

export type UserSettings = {
  notifications: ReminderSettings
  display: DisplayPreferences
  template: ReportTemplate
  updatedAt: Date | null
}

export type AsyncState<T> = {
  data: T
  isLoading: boolean
  error: string | null
}

export type AuthUser = {
  userId: number
  userName: string
  email: string
  hasPassword: boolean
  timeZone: string
  colorTheme: "light" | "dark"
  weekStartDay: "monday" | "sunday"
}
