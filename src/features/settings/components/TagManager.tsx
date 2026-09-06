import { zodResolver } from "@hookform/resolvers/zod"
import { Plus } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { TagChip } from "@/features/tasks/components/TagChip"
import { useTags } from "@/features/tasks/hooks/useTags"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import { TAG_NAME_MAX_LENGTH } from "@/features/tasks/lib/tagName"
import { SettingsRow } from "@/features/settings/components/SettingsRow"
import { SettingsSection } from "@/features/settings/components/SettingsSection"
import type { Tag } from "@/types"

const UNDO_DURATION_MS = 5000

const tagSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "タグ名を入力してください")
    .max(TAG_NAME_MAX_LENGTH, `${TAG_NAME_MAX_LENGTH}文字以内で入力してください`),
})

type TagFormValues = z.infer<typeof tagSchema>

export function TagManager() {
  const { data: tags, isLoading, error, retry, addTag, removeTag, restoreTag } = useTags()
  const { detachTag } = useTasks()
  const [addOpen, setAddOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Tag | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TagFormValues>({ resolver: zodResolver(tagSchema) })

  const onAddSubmit = handleSubmit(({ name }) => {
    addTag(name)
    reset()
    setAddOpen(false)
  })

  // 削除は即時。5秒間は「元に戻す」で復元でき、期限が切れたらタスクからもタグを外す
  const confirmDelete = () => {
    if (!pendingDelete) return
    const removed = pendingDelete
    let undone = false
    setPendingDelete(null)
    removeTag(removed.id)
    const finalize = () => {
      if (!undone) detachTag(removed.id)
    }
    toast("削除しました", {
      duration: UNDO_DURATION_MS,
      action: {
        label: "元に戻す",
        onClick: () => {
          undone = true
          restoreTag(removed)
        },
      },
      onAutoClose: finalize,
      onDismiss: finalize,
    })
  }

  const renderTags = () => {
    if (isLoading) {
      return (
        <>
          <Skeleton className="h-6 w-14 rounded-full" />
          <Skeleton className="h-6 w-14 rounded-full" />
          <Skeleton className="h-6 w-14 rounded-full" />
        </>
      )
    }
    if (error) {
      return (
        <>
          <span className="text-[13px] text-destructive">{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={retry}>
            再試行
          </Button>
        </>
      )
    }
    if (tags.length === 0) {
      return <span className="text-[13px] text-muted-foreground-soft">タグはまだありません</span>
    }
    return tags.map((tag) => (
      <TagChip key={tag.id} label={tag.name} onRemove={() => setPendingDelete(tag)} />
    ))
  }

  return (
    <SettingsSection title="タグ管理">
      <SettingsRow label="タグ" description="タスクの分類と、ふりかえりの集計に使われます">
        <div className="flex min-w-0 max-w-full flex-wrap items-center justify-end gap-1.5">
          {renderTags()}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading || error !== null}
            className="h-auto gap-1 rounded-full border-input px-2.5 py-[3px] text-[11px] text-muted-foreground"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="size-3" />
            タグを追加
          </Button>
        </div>
      </SettingsRow>

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open)
          if (!open) reset()
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>タグを追加</DialogTitle>
            <DialogDescription>タスクの分類に使う新しいタグを作成します。</DialogDescription>
          </DialogHeader>
          <form onSubmit={onAddSubmit} className="flex flex-col gap-1.5">
            <Label htmlFor="new-tag-name" className="text-[13px] font-normal text-muted-foreground">
              タグ名
            </Label>
            <Input id="new-tag-name" placeholder="例：副業" autoFocus {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </form>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              キャンセル
            </Button>
            <Button type="button" onClick={onAddSubmit}>
              追加する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>タグを削除しますか？</DialogTitle>
            <DialogDescription>
              「{pendingDelete?.name}」を削除します。このタグが付いたタスクからも外れます。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingDelete(null)}>
              キャンセル
            </Button>
            <Button type="button" variant="destructive" onClick={confirmDelete}>
              削除する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  )
}
