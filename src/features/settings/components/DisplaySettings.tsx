import { useTheme } from "next-themes"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useSettings } from "@/features/settings/hooks/useSettings"
import { SettingsRow } from "@/features/settings/components/SettingsRow"
import { SettingsSection } from "@/features/settings/components/SettingsSection"
import type { Theme, WeekStart } from "@/types"

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "ライト" },
  { value: "dark", label: "ダーク" },
]

export function DisplaySettings() {
  const { settings, updateSettings } = useSettings()
  const { setTheme } = useTheme()
  const { theme, weekStart } = settings.display

  // 見た目は即時に切り替え、保存後の購読でも同じ値が来る
  const changeTheme = (next: Theme) => {
    setTheme(next)
    updateSettings({ display: { theme: next } })
  }

  return (
    <SettingsSection title="表示設定">
      <SettingsRow
        label="テーマ"
        description={<span className="hidden md:inline">画面の配色を切り替えます</span>}
      >
        <Tabs value={theme} onValueChange={(value) => changeTheme(value as Theme)}>
          <TabsList className="h-auto gap-0.5 rounded-lg border border-input bg-card p-1 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
            {THEME_OPTIONS.map((option) => (
              <TabsTrigger
                key={option.value}
                value={option.value}
                className="rounded-md px-4 py-1.5 text-[13px] data-[state=active]:bg-accent-soft data-[state=active]:text-primary-deep data-[state=active]:shadow-none"
              >
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </SettingsRow>
      <SettingsRow
        label="週の開始曜日"
        description={<span className="hidden md:inline">提出カレンダーと「今週」の集計に使われます</span>}
      >
        <Select
          value={weekStart}
          onValueChange={(value) => updateSettings({ display: { weekStart: value as WeekStart } })}
        >
          <SelectTrigger className="w-[110px] rounded-md border-input bg-card px-3 py-2 text-[13px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monday">月曜日</SelectItem>
            <SelectItem value="sunday">日曜日</SelectItem>
          </SelectContent>
        </Select>
      </SettingsRow>
    </SettingsSection>
  )
}
