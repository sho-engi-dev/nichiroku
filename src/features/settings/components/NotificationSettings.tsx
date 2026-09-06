import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { useSettings } from "@/features/settings/hooks/useSettings"
import { SettingsRow } from "@/features/settings/components/SettingsRow"
import { SettingsSection } from "@/features/settings/components/SettingsSection"
import { useAuth } from "@/hooks/useAuth"
import type { ReminderSettings } from "@/types"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TIME_INPUT_CLASS =
  "h-8 w-[118px] rounded-md border border-input bg-card px-2 font-mono text-sm text-foreground outline-none focus-visible:border-ring"

function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Tokyo"
}

export function NotificationSettings() {
  const { user } = useAuth()
  const { settings, isLoading, updateSettings } = useSettings()
  const reminders = settings.notifications
  const fallbackEmail = user?.email ?? ""
  const [emailDraft, setEmailDraft] = useState(reminders.email)

  useEffect(() => {
    setEmailDraft(reminders.email)
  }, [reminders.email])

  // 保存のたびに端末のタイムゾーンも記録し、送信時刻の判定に使う
  const save = (patch: Partial<ReminderSettings>) => {
    updateSettings({ notifications: { ...patch, timeZone: browserTimeZone() } })
  }

  const commitEmail = () => {
    const next = emailDraft.trim()
    if (next === reminders.email) return
    if (next !== "" && !EMAIL_PATTERN.test(next)) {
      toast.error("メールアドレスの形式が正しくありません")
      setEmailDraft(reminders.email)
      return
    }
    save({ email: next })
    toast("送信先を保存しました")
  }

  if (isLoading) {
    return (
      <SettingsSection title="通知・リマインド">
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-10 w-full rounded-md" />
        <Skeleton className="h-10 w-full rounded-md" />
      </SettingsSection>
    )
  }

  return (
    <SettingsSection title="通知・リマインド">
      <SettingsRow
        label="送信先メールアドレス"
        description={
          <>
            <span className="md:hidden">空欄ならログインのアドレスへ</span>
            <span className="hidden md:inline">
              リマインドはメールで届きます。空欄ならログインのアドレス（{fallbackEmail || "未設定"}）に送ります
            </span>
          </>
        }
      >
        <Input
          type="email"
          value={emailDraft}
          placeholder={fallbackEmail || "name@example.com"}
          onChange={(event) => setEmailDraft(event.target.value)}
          onBlur={commitEmail}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
          }}
          className="h-9 w-[220px] max-w-full rounded-md border-input bg-card text-sm md:w-[260px]"
        />
      </SettingsRow>
      <SettingsRow
        label="日報リマインド"
        description={
          <>
            <span className="md:hidden">未提出のときだけ通知</span>
            <span className="hidden md:inline">その日まだ提出していないときだけ通知します</span>
          </>
        }
      >
        <input
          type="time"
          value={reminders.reportReminderTime}
          onChange={(event) => {
            if (event.target.value) save({ reportReminderTime: event.target.value })
          }}
          aria-label="日報リマインドの時刻"
          className={TIME_INPUT_CLASS}
        />
        <Switch
          checked={reminders.reportReminderEnabled}
          onCheckedChange={(checked) => save({ reportReminderEnabled: checked })}
        />
      </SettingsRow>
      <SettingsRow
        label="期限リマインド"
        description={
          <>
            <span className="md:hidden">前日にお知らせ</span>
            <span className="hidden md:inline">翌日が期限のタスクを前日にお知らせします</span>
          </>
        }
      >
        <span className="hidden text-sm text-muted-foreground md:inline">前日</span>
        <input
          type="time"
          value={reminders.dueReminderTime}
          onChange={(event) => {
            if (event.target.value) save({ dueReminderTime: event.target.value })
          }}
          aria-label="期限リマインドの時刻"
          className={TIME_INPUT_CLASS}
        />
        <Switch
          checked={reminders.dueReminderEnabled}
          onCheckedChange={(checked) => save({ dueReminderEnabled: checked })}
        />
      </SettingsRow>
      <SettingsRow
        label="習慣の声かけ"
        description={
          <>
            <span className="md:hidden">3日途切れたら朝にお知らせ</span>
            <span className="hidden md:inline">3日途切れたら朝9時にそっとお知らせします</span>
          </>
        }
      >
        <Switch
          checked={reminders.habitNudgeEnabled}
          onCheckedChange={(checked) => save({ habitNudgeEnabled: checked })}
        />
      </SettingsRow>
      <p className="text-xs text-muted-foreground-soft">
        時刻はこの端末のタイムゾーン（{reminders.timeZone || browserTimeZone()}）で判定します。
      </p>
    </SettingsSection>
  )
}
