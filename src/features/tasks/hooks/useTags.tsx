import { Timestamp, deleteDoc, doc, onSnapshot, setDoc } from "firebase/firestore"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { toast } from "sonner"

import { useAuth } from "@/hooks/useAuth"
import { tagDoc, tagsCollection } from "@/lib/firestore"
import type { Tag } from "@/types"

type TagsContextValue = {
  data: Tag[]
  isLoading: boolean
  error: string | null
  retry: () => void
  /** 追加したタグのIDを返す（未ログイン時は null）。クイック追加の `#タグ` 作成に使う */
  addTag: (name: string) => string | null
  removeTag: (id: string) => void
  /** 削除の取り消し。元の並び順（作成日時）を保って戻す */
  restoreTag: (tag: Tag) => void
}

const TagsContext = createContext<TagsContextValue | null>(null)

const createdAtMillis = (value: unknown): number =>
  value instanceof Timestamp ? value.toMillis() : 0

export function TagsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [data, setData] = useState<Tag[]>([])
  const [loadedUid, setLoadedUid] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const isLoading = user !== null && loadedUid !== String(user.userId) && error === null
  // Tag 型には持たせない作成日時を、Undo のために覚えておく
  const createdAtRef = useRef(new Map<string, Timestamp>())

  useEffect(() => {
    if (!user) {
      setData([])
      setLoadedUid(null)
      setError(null)
      return
    }

    setError(null)
    const uid = String(user.userId)
    const unsubscribe = onSnapshot(
      tagsCollection(uid),
      (snapshot) => {
        const tags = snapshot.docs
          .map((docSnap) => {
            const raw = docSnap.data()
            if (raw.createdAt instanceof Timestamp) createdAtRef.current.set(docSnap.id, raw.createdAt)
            return {
              tag: { id: docSnap.id, name: String(raw.name ?? ""), color: raw.color ?? null } satisfies Tag,
              order: createdAtMillis(raw.createdAt),
            }
          })
          .sort((a, b) => a.order - b.order)
          .map(({ tag }) => tag)
        setData(tags)
        setLoadedUid(uid)
      },
      () => {
        setError("タグを読み込めませんでした。")
      },
    )
    return unsubscribe
  }, [user, attempt])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  const addTag = useCallback(
    (name: string): string | null => {
      if (!user) return null
      const ref = doc(tagsCollection(String(user.userId)))
      setDoc(ref, { name, color: null, createdAt: Timestamp.now() }).catch(() => {
        toast.error("タグを追加できませんでした。")
      })
      return ref.id
    },
    [user],
  )

  const removeTag = useCallback(
    (id: string) => {
      if (!user) return
      deleteDoc(tagDoc(String(user.userId), id)).catch(() => {
        toast.error("タグを削除できませんでした。")
      })
    },
    [user],
  )

  const restoreTag = useCallback(
    (tag: Tag) => {
      if (!user) return
      setDoc(tagDoc(String(user.userId), tag.id), {
        name: tag.name,
        color: tag.color,
        createdAt: createdAtRef.current.get(tag.id) ?? Timestamp.now(),
      }).catch(() => {
        toast.error("タグを元に戻せませんでした。")
      })
    },
    [user],
  )

  const value: TagsContextValue = { data, isLoading, error, retry, addTag, removeTag, restoreTag }

  return <TagsContext.Provider value={value}>{children}</TagsContext.Provider>
}

export function useTags(): TagsContextValue {
  const context = useContext(TagsContext)
  if (!context) {
    throw new Error("useTags must be used within a TagsProvider")
  }
  return context
}
