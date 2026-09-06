import { describe, expect, it } from "vitest"

import { getAuthErrorMessage } from "@/features/auth/lib/authErrors"

describe("getAuthErrorMessage", () => {
  it("メールアドレスまたはパスワードが違う場合のメッセージを返す", () => {
    expect(getAuthErrorMessage({ code: "auth/invalid-credential" })).toBe(
      "メールアドレスまたはパスワードが正しくありません",
    )
    expect(getAuthErrorMessage({ code: "auth/wrong-password" })).toBe(
      "メールアドレスまたはパスワードが正しくありません",
    )
    expect(getAuthErrorMessage({ code: "auth/user-not-found" })).toBe(
      "メールアドレスまたはパスワードが正しくありません",
    )
  })

  it("メールアドレス重複のメッセージを返す", () => {
    expect(getAuthErrorMessage({ code: "auth/email-already-in-use" })).toBe(
      "このメールアドレスは既に登録されています",
    )
  })

  it("未知のエラーコードには汎用メッセージを返す", () => {
    expect(getAuthErrorMessage({ code: "auth/something-unexpected" })).toBe(
      "エラーが発生しました。もう一度お試しください",
    )
  })

  it("codeを持たない値には汎用メッセージを返す", () => {
    expect(getAuthErrorMessage(new Error("network down"))).toBe(
      "エラーが発生しました。もう一度お試しください",
    )
    expect(getAuthErrorMessage(null)).toBe("エラーが発生しました。もう一度お試しください")
    expect(getAuthErrorMessage(undefined)).toBe("エラーが発生しました。もう一度お試しください")
    expect(getAuthErrorMessage("plain string")).toBe(
      "エラーが発生しました。もう一度お試しください",
    )
  })
})

describe("getAuthErrorMessage（アカウント設定）", () => {
  it("再ログインが必要な場合のメッセージを返す", () => {
    expect(getAuthErrorMessage({ code: "auth/requires-recent-login" })).toBe(
      "安全のため、いちどログアウトして再ログインしてからお試しください",
    )
  })
})
