import dayjs from "dayjs"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

type MoveToDateDialogProps = {
  open: boolean
  taskTitle: string
  onOpenChange: (open: boolean) => void
  onConfirm: (date: Date) => void
}

// カードを「今後」列へドロップしたときに期限を選ぶ
export function MoveToDateDialog({ open, taskTitle, onOpenChange, onConfirm }: MoveToDateDialogProps) {
  const tomorrow = dayjs().add(1, "day").startOf("day")
  const nextWeek = dayjs().add(7, "day").startOf("day")
  const [value, setValue] = useState(tomorrow.format("YYYY-MM-DD"))

  useEffect(() => {
    if (open) setValue(dayjs().add(1, "day").format("YYYY-MM-DD"))
  }, [open])

  const chipClass = (active: boolean) =>
    cn(
      "rounded-full px-3 py-[5px] text-[13px] transition-colors",
      active
        ? "bg-accent-soft font-medium text-primary-deep"
        : "border border-input bg-card text-muted-foreground hover:bg-accent-soft",
    )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>期限を選ぶ</DialogTitle>
          <DialogDescription className="break-words">
            「{taskTitle}」を今後の予定に移します。
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={chipClass(value === tomorrow.format("YYYY-MM-DD"))}
            onClick={() => setValue(tomorrow.format("YYYY-MM-DD"))}
          >
            明日
          </button>
          <button
            type="button"
            className={chipClass(value === nextWeek.format("YYYY-MM-DD"))}
            onClick={() => setValue(nextWeek.format("YYYY-MM-DD"))}
          >
            来週
          </button>
          <input
            type="date"
            value={value}
            min={tomorrow.format("YYYY-MM-DD")}
            onChange={(event) => {
              if (event.target.value) setValue(event.target.value)
            }}
            className="rounded-md border border-input bg-card px-2 py-1.5 text-sm text-foreground outline-none"
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button
            type="button"
            disabled={!dayjs(value).isAfter(dayjs(), "day")}
            onClick={() => onConfirm(dayjs(value).startOf("day").toDate())}
          >
            この日にする
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
