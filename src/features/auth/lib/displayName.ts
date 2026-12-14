type DisplayNameSource = {
  userName: string
  email: string
}

export function getDisplayName(user: DisplayNameSource | null): string {
  const userName = user?.userName.trim()
  if (userName) return userName
  return user?.email ?? "ゲスト"
}
