import { onSnapshot, setDoc } from "firebase/firestore"
import { useTheme } from "next-themes"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { toast } from "sonner"

import {
  DEFAULT_SETTINGS,
  settingsFromFirestore,
  settingsToFirestore,
  type SettingsPatch,
} from "@/features/settings/lib/settingsConverter"
import { useAuth } from "@/hooks/useAuth"
import { settingsDoc } from "@/lib/firestore"
import type { UserSettings } from "@/types"

export const PREFERENCES_DOC_ID = "preferences"

type SettingsContextValue = {
  settings: UserSettings
  isLoading: boolean
  error: string | null
  retry: () => void
  updateSettings: (patch: SettingsPatch) => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { setTheme } = useTheme()
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS)
  const [loadedUid, setLoadedUid] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const isLoading = user !== null && loadedUid !== String(user.userId) && error === null

  useEffect(() => {
    if (!user) {
      setSettings(DEFAULT_SETTINGS)
      setLoadedUid(null)
      setError(null)
      return
    }

    setError(null)
    const uid = String(user.userId)
    const unsubscribe = onSnapshot(
      settingsDoc(uid, PREFERENCES_DOC_ID),
      (snapshot) => {
        setSettings(settingsFromFirestore(snapshot.data()))
        setLoadedUid(uid)
      },
      () => {
        setError("設定を読み込めませんでした。")
      },
    )
    return unsubscribe
  }, [user, attempt])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  // テーマは next-themes（class="dark"）に反映する。ログアウト中は既定のライト
  useEffect(() => {
    setTheme(settings.display.theme)
  }, [settings.display.theme, setTheme])

  const updateSettings = useCallback(
    (patch: SettingsPatch) => {
      if (!user) return
      setDoc(settingsDoc(String(user.userId), PREFERENCES_DOC_ID), settingsToFirestore(patch), {
        merge: true,
      }).catch(() => {
        toast.error("設定を保存できませんでした。")
      })
    },
    [user],
  )

  const value: SettingsContextValue = { settings, isLoading, error, retry, updateSettings }

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext)
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider")
  }
  return context
}
