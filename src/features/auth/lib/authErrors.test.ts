import { describe, expect, it } from "vitest"

import { getAuthErrorMessage } from "@/features/auth/lib/authErrors"
import { ApiError } from "@/lib/api"

describe("getAuthErrorMessage", () => {
  it("メールアドレスまたはパスワードが違う場合のメッセージを返す", () => {
    expect(getAuthErrorMessage(new ApiError(401, "invalid_credentials"))).toBe(
      "メールアドレスまたはパスワードが正しくありません",
    )
  })

  it("メールアドレス重複のメッセージを返す", () => {
    expect(getAuthErrorMessage(new ApiError(409, "email_already_registered"))).toBe(
      "このメールアドレスは既に登録されています",
    )
  })

  it("再設定リンクが使えない場合のメッセージを返す", () => {
    expect(getAuthErrorMessage(new ApiError(400, "invalid_reset_token"))).toBe(
      "リンクの有効期限が切れているか、すでに使われています。もう一度再設定メールを送ってください",
    )
  })

  it("Googleのポップアップを閉じた場合のメッセージを返す", () => {
    expect(getAuthErrorMessage({ code: "google_popup_closed" })).toBe("ログインがキャンセルされました")
  })

  it("サーバーに届かない場合のメッセージを返す", () => {
    expect(getAuthErrorMessage(new ApiError(0, "network_error"))).toBe(
      "通信エラーが発生しました。ネットワークをご確認ください",
    )
  })

  it("未知のエラーコードには汎用メッセージを返す", () => {
    expect(getAuthErrorMessage(new ApiError(500, "something_unexpected"))).toBe(
      "エラーが発生しました。もう一度お試しください",
    )
  })

  it("codeを持たない値には汎用メッセージを返す", () => {
    expect(getAuthErrorMessage(new Error("network down"))).toBe(
      "エラーが発生しました。もう一度お試しください",
    )
  })
})
