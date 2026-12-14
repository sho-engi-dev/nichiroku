type ErrorWithCode = {
  code: string
}

function hasErrorCode(error: unknown): error is ErrorWithCode {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  )
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "メールアドレスまたはパスワードが正しくありません",
  email_already_registered: "このメールアドレスは既に登録されています",
  invalid_reset_token:
    "リンクの有効期限が切れているか、すでに使われています。もう一度再設定メールを送ってください",
  invalid_google_login: "Googleでのログインを確認できませんでした。もう一度お試しください",
  email_linked_to_other_google_account: "このメールアドレスは別のGoogleアカウントと連携済みです",
  google_login_not_configured: "Googleでのログインは現在ご利用いただけません",
  google_popup_closed: "ログインがキャンセルされました",
  validation_error: "入力内容をご確認ください",
  network_error: "通信エラーが発生しました。ネットワークをご確認ください",
  not_supported_yet: "この操作は現在準備中です",
}

const DEFAULT_AUTH_ERROR_MESSAGE = "エラーが発生しました。もう一度お試しください"

export function getAuthErrorMessage(error: unknown): string {
  if (!hasErrorCode(error)) return DEFAULT_AUTH_ERROR_MESSAGE
  return AUTH_ERROR_MESSAGES[error.code] ?? DEFAULT_AUTH_ERROR_MESSAGE
}
