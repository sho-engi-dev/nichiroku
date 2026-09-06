import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  type User,
} from "firebase/auth"
import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { toast } from "sonner"

import { seedDefaultTags } from "@/features/auth/lib/defaultTags"
import { auth } from "@/lib/firebase"

type AuthContextValue = {
  user: User | null
  isLoading: boolean
  /** メール＋パスワードでログインしているか（パスワード変更・再認証の可否） */
  hasPasswordProvider: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
  updateDisplayName: (name: string) => Promise<void>
  /** 新しいメールアドレスへ確認メールを送る。リンクを開くと変更が完了する */
  changeEmail: (newEmail: string, currentPassword: string) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

// 既定タグの投入に失敗しても登録自体は成功させる（設定画面から手動で追加できる）
async function seedDefaultTagsSafely(userId: string) {
  try {
    await seedDefaultTags(userId)
  } catch {
    toast.error("既定タグを作成できませんでした。設定画面から追加できます。")
  }
}

function requireCurrentUser(): User {
  const current = auth.currentUser
  if (!current) throw new Error("auth/not-signed-in")
  return current
}

function usesPasswordProvider(user: User | null): boolean {
  return user?.providerData.some((info) => info.providerId === EmailAuthProvider.PROVIDER_ID) ?? false
}

// メール変更・パスワード変更は直近のログインが必要なので、その場で再認証する
async function reauthenticate(current: User, currentPassword: string) {
  if (usesPasswordProvider(current) && current.email) {
    await reauthenticateWithCredential(
      current,
      EmailAuthProvider.credential(current.email, currentPassword),
    )
    return
  }
  await reauthenticateWithPopup(current, new GoogleAuthProvider())
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  // Firebase の User はプロフィール更新時に同じ参照が書き換わるので、再描画のために更新回数を持つ
  const [, setProfileVersion] = useState(0)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setIsLoading(false)
    })
    return unsubscribe
  }, [])

  const refreshUser = () => {
    setUser(auth.currentUser)
    setProfileVersion((version) => version + 1)
  }

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }

  const signUp = async (email: string, password: string, name: string) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(credential.user, { displayName: name })
    refreshUser()
    await seedDefaultTagsSafely(credential.user.uid)
  }

  const signInWithGoogle = async () => {
    const credential = await signInWithPopup(auth, new GoogleAuthProvider())
    if (getAdditionalUserInfo(credential)?.isNewUser) {
      await seedDefaultTagsSafely(credential.user.uid)
    }
  }

  const signOut = async () => {
    await firebaseSignOut(auth)
  }

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email)
  }

  const updateDisplayName = async (name: string) => {
    await updateProfile(requireCurrentUser(), { displayName: name })
    refreshUser()
  }

  const changeEmail = async (newEmail: string, currentPassword: string) => {
    const current = requireCurrentUser()
    await reauthenticate(current, currentPassword)
    await verifyBeforeUpdateEmail(current, newEmail)
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const current = requireCurrentUser()
    await reauthenticate(current, currentPassword)
    await updatePassword(current, newPassword)
  }

  const value: AuthContextValue = {
    user,
    isLoading,
    hasPasswordProvider: usesPasswordProvider(user),
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    sendPasswordReset,
    updateDisplayName,
    changeEmail,
    changePassword,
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
