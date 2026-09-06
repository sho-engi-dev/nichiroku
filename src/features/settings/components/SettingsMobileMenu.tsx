import { useSearchParams } from "react-router-dom"

import { SettingsNavRow } from "@/features/settings/components/SettingsNavRow"
import { useDataExport } from "@/features/settings/hooks/useDataExport"

function NavCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col divide-y divide-border rounded-[10px] border border-border bg-card px-5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
      {children}
    </div>
  )
}

export function SettingsMobileMenu() {
  const [, setSearchParams] = useSearchParams()
  const { handleExport, handleImport } = useDataExport()

  const goTo = (view: string) => setSearchParams({ view })

  return (
    <div className="flex w-full flex-col gap-3.5 md:hidden">
      <NavCard>
        <SettingsNavRow label="タグ管理" description="タスクの分類に使うタグ" onClick={() => goTo("tags")} />
      </NavCard>

      <NavCard>
        <SettingsNavRow label="エクスポート" description="タスクと日報をJSONで書き出し" onClick={handleExport} />
        <SettingsNavRow label="インポート" onClick={handleImport} />
      </NavCard>

      <NavCard>
        <SettingsNavRow
          label="アカウント設定"
          description="メールアドレス・パスワード"
          onClick={() => goTo("account")}
        />
      </NavCard>

      <p className="px-1 text-[13px] text-muted-foreground-soft">日録 バージョン 1.0.0</p>
    </div>
  )
}
