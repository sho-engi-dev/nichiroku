export type NavItem = {
  to: string
  label: string
  mobileLabel: string
}

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "ダッシュボード", mobileLabel: "今日" },
  { to: "/tasks", label: "タスク", mobileLabel: "タスク" },
  { to: "/reports", label: "日報", mobileLabel: "日報" },
  { to: "/analytics", label: "ふりかえり", mobileLabel: "ふりかえり" },
  { to: "/settings", label: "設定", mobileLabel: "設定" },
]
