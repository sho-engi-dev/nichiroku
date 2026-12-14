import { describe, expect, it } from "vitest"

import { getDisplayName } from "@/features/auth/lib/displayName"

describe("getDisplayName", () => {
  it("名前が設定されていればそれを返す", () => {
    expect(getDisplayName({ userName: "千葉太郎", email: "chiba@example.com" })).toBe("千葉太郎")
  })

  it("名前が空白だけならメールアドレスにフォールバックする", () => {
    expect(getDisplayName({ userName: "  ", email: "chiba@example.com" })).toBe("chiba@example.com")
  })

  it("ユーザーがnullなら「ゲスト」を返す", () => {
    expect(getDisplayName(null)).toBe("ゲスト")
  })
})
