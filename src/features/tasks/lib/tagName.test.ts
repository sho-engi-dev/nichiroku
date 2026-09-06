import { describe, expect, it } from "vitest"

import { findTagByName, isValidTagName } from "@/features/tasks/lib/tagName"

const tags = [
  { id: "tag-work", name: "仕事", color: null },
  { id: "tag-en", name: "English", color: null },
]

describe("findTagByName", () => {
  it("同じ名前のタグを返す（全角・大文字小文字は無視）", () => {
    expect(findTagByName(tags, "仕事")?.id).toBe("tag-work")
    expect(findTagByName(tags, " english ")?.id).toBe("tag-en")
    expect(findTagByName(tags, "Ｅｎｇｌｉｓｈ")?.id).toBe("tag-en")
    expect(findTagByName(tags, "学習")).toBeUndefined()
    expect(findTagByName(tags, "")).toBeUndefined()
  })
})

describe("isValidTagName", () => {
  it("1〜12文字だけ許可する", () => {
    expect(isValidTagName("a")).toBe(true)
    expect(isValidTagName("十二文字ちょうどのタグ名です")).toBe(false)
    expect(isValidTagName("   ")).toBe(false)
    expect(isValidTagName("１２３４５６７８９０１２")).toBe(true)
  })
})
