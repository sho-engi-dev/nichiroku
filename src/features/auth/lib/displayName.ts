type DisplayNameSource = {
  displayName: string | null
  email: string | null
}

export function getDisplayName(user: DisplayNameSource | null): string {
  const displayName = user?.displayName?.trim()
  if (displayName) return displayName
  return user?.email ?? "ゲスト"
}
