import type { Tag } from "@/types"

export const TAG_NAME_MAX_LENGTH = 12

// 全角・半角や大文字小文字の違いを同じタグ名として扱う
export function normalizeTagName(name: string): string {
  return name.normalize("NFKC").trim().toLowerCase()
}

export function findTagByName(tags: Tag[], name: string): Tag | undefined {
  const key = normalizeTagName(name)
  if (!key) return undefined
  return tags.find((tag) => normalizeTagName(tag.name) === key)
}

export function isValidTagName(name: string): boolean {
  const trimmed = name.trim()
  return trimmed.length > 0 && trimmed.length <= TAG_NAME_MAX_LENGTH
}
