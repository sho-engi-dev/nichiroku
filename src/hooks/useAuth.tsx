import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { toast } from "sonner"

import * as authApi from "@/features/auth/lib/authApi"
import { requestGoogleAuthCode } from "@/features/auth/lib/googleSignIn"
import { ApiError } from "@/lib/api"
import type { AuthUser } from "@/types"

type AuthContextValue = {
  user: AuthUser | null
  isLoading: boolean
  hasPasswordProvider: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
  confirmPasswordReset: (token: string, newPassword: string) => Promise<void>
  updateDisplayName: (name: string) => Promise<void>
  changeEmail: (newEmail: string, currentPassword: string) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

// TODO: 設定画面をバックエンドに移すときに実装する
async function notSupportedYet(): Promise<void> {
  throw new ApiError(0, "not_supported_yet")
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    authApi
      .fetchCurrentUser()
      .then((current) => {
        if (!cancelled) setUser(current)
      })
      .catch(() => {
        if (!cancelled) toast.error("サーバーに接続できませんでした。時間をおいて再読み込みしてください")
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    setUser(await authApi.loginWithPassword(email, password))
  }

  const signUp = async (email: string, password: string, name: string) => {
    setUser(await authApi.signupWithPassword(name, email, password))
  }

  const signInWithGoogle = async () => {
    const code = await requestGoogleAuthCode()
    setUser(await authApi.loginWithGoogleCode(code))
  }

  const signOut = async () => {
    await authApi.logout()
    setUser(null)
  }

  const value: AuthContextValue = {
    user,
    isLoading,
    hasPasswordProvider: user?.hasPassword ?? false,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    sendPasswordReset: authApi.requestPasswordReset,
    confirmPasswordReset: authApi.confirmPasswordReset,
    updateDisplayName: notSupportedYet,
    changeEmail: notSupportedYet,
    changePassword: notSupportedYet,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
