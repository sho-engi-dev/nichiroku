type FirebaseAuthErrorLike = {
  code: string
}

function isFirebaseAuthErrorLike(error: unknown): error is FirebaseAuthErrorLike {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  )
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  "auth/invalid-credential": "メールアドレスまたはパスワードが正しくありません",
  "auth/wrong-password": "メールアドレスまたはパスワードが正しくありません",
  "auth/user-not-found": "メールアドレスまたはパスワードが正しくありません",
  "auth/email-already-in-use": "このメールアドレスは既に登録されています",
  "auth/weak-password": "パスワードは8文字以上で入力してください",
  "auth/too-many-requests": "しばらく時間をおいてから再度お試しください",
  "auth/popup-closed-by-user": "ログインがキャンセルされました",
  "auth/network-request-failed": "通信エラーが発生しました。ネットワークをご確認ください",
  "auth/requires-recent-login": "安全のため、いちどログアウトして再ログインしてからお試しください",
  "auth/invalid-email": "メールアドレスの形式が正しくありません",
  "auth/user-mismatch": "現在ログイン中のアカウントと一致しません",
  "auth/missing-password": "パスワードを入力してください",
}

const DEFAULT_AUTH_ERROR_MESSAGE = "エラーが発生しました。もう一度お試しください"

export function getAuthErrorMessage(error: unknown): string {
  if (!isFirebaseAuthErrorLike(error)) return DEFAULT_AUTH_ERROR_MESSAGE
  return AUTH_ERROR_MESSAGES[error.code] ?? DEFAULT_AUTH_ERROR_MESSAGE
}
