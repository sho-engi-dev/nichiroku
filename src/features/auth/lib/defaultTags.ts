import { Timestamp, writeBatch } from "firebase/firestore"

import { db } from "@/lib/firebase"
import { tagDoc } from "@/lib/firestore"
import type { Tag } from "@/types"

// 新規登録時に投入する既定タグ
export const DEFAULT_TAGS: Tag[] = [
  { id: "tag-work", name: "仕事", color: null },
  { id: "tag-study", name: "学習", color: null },
  { id: "tag-life", name: "生活", color: null },
]

// 固定IDへの set なので、何度呼んでも重複しない
export async function seedDefaultTags(userId: string): Promise<void> {
  const batch = writeBatch(db)
  const base = Date.now()
  DEFAULT_TAGS.forEach((tag, index) => {
    batch.set(tagDoc(userId, tag.id), {
      name: tag.name,
      color: tag.color,
      createdAt: Timestamp.fromMillis(base + index),
    })
  })
  await batch.commit()
}
