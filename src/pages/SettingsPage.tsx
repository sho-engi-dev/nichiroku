import { useSearchParams } from "react-router-dom"

import { AccountSettings } from "@/features/settings/components/AccountSettings"
import { DataExport } from "@/features/settings/components/DataExport"
import { DisplaySettings } from "@/features/settings/components/DisplaySettings"
import { NotificationSettings } from "@/features/settings/components/NotificationSettings"
import { SettingsBreadcrumb } from "@/features/settings/components/SettingsBreadcrumb"
import { SettingsMobileMenu } from "@/features/settings/components/SettingsMobileMenu"
import { TagManager } from "@/features/settings/components/TagManager"

export function SettingsPage() {
  const [searchParams] = useSearchParams()
  const view = searchParams.get("view")

  if (view === "account") {
    return (
      <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
        <AccountSettings />
      </div>
    )
  }

  if (view === "tags") {
    return (
      <div className="flex w-full flex-col gap-5 px-4 py-5 md:hidden">
        <SettingsBreadcrumb current="タグ管理" />
        <h1 className="font-serif text-xl text-heading">タグ管理</h1>
        <TagManager />
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col gap-5 px-4 py-5 md:px-9 md:py-7">
      <h1 className="font-serif text-xl text-heading md:text-[26px]">設定</h1>
      <NotificationSettings />
      <DisplaySettings />

      <div className="hidden w-full flex-col gap-5 md:flex">
        <TagManager />
        <DataExport />
      </div>

      <SettingsMobileMenu />
    </div>
  )
}
