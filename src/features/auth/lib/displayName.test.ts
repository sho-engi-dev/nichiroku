import { describe, expect, it } from "vitest"

import { getDisplayName } from "@/features/auth/lib/displayName"

describe("getDisplayName", () => {
  it("表示名が設定されていればそれを返す", () => {
    expect(getDisplayName({ displayName: "千葉太郎", email: "chiba@example.com" })).toBe(
      "千葉太郎",
    )
  })

  it("表示名が空文字ならメールアドレスにフォールバックする", () => {
    expect(getDisplayName({ displayName: "", email: "chiba@example.com" })).toBe(
      "chiba@example.com",
    )
  })

  it("表示名が未設定ならメールアドレスにフォールバックする", () => {
    expect(getDisplayName({ displayName: null, email: "chiba@example.com" })).toBe(
      "chiba@example.com",
    )
  })

  it("ユーザーがnullなら「ゲスト」を返す", () => {
    expect(getDisplayName(null)).toBe("ゲスト")
  })
})
