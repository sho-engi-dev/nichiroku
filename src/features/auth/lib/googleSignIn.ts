// 認可コード方式を使う。ID トークン方式だと Google 製のボタンしか使えず、デザインに合わせられない

const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client"

type CodeResponse = { code?: string; error?: string }
type ErrorResponse = { type: string }
type CodeClientConfig = {
  client_id: string
  scope: string
  ux_mode: "popup"
  callback: (response: CodeResponse) => void
  error_callback: (error: ErrorResponse) => void
}
type CodeClient = { requestCode: () => void }

declare global {
  interface Window {
    google?: { accounts: { oauth2: { initCodeClient: (config: CodeClientConfig) => CodeClient } } }
  }
}

export class GoogleSignInError extends Error {
  readonly code: string

  constructor(code: string) {
    super(code)
    this.name = "GoogleSignInError"
    this.code = code
  }
}

let scriptPromise: Promise<void> | null = null

// クリック後に読み込むとポップアップがブロックされるので、先に読み込んでおく
export function preloadGoogleSignIn(): Promise<void> {
  if (window.google) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = GOOGLE_SCRIPT_URL
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new GoogleSignInError("network_error"))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

export async function requestGoogleAuthCode(): Promise<string> {
  const clientId: unknown = import.meta.env.VITE_GOOGLE_CLIENT_ID
  if (typeof clientId !== "string" || clientId === "") {
    throw new GoogleSignInError("google_login_not_configured")
  }
  await preloadGoogleSignIn()
  const oauth2 = window.google?.accounts.oauth2
  if (!oauth2) throw new GoogleSignInError("network_error")

  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initCodeClient({
      client_id: clientId,
      scope: "openid email profile",
      ux_mode: "popup",
      callback: (response) => {
        if (response.code) resolve(response.code)
        else reject(new GoogleSignInError("google_popup_closed"))
      },
      error_callback: (error) => {
        reject(new GoogleSignInError(error.type === "popup_closed" ? "google_popup_closed" : "invalid_google_login"))
      },
    })
    client.requestCode()
  })
}
