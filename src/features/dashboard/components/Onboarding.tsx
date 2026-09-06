import dayjs from "dayjs"
import { Play } from "lucide-react"

import { StampBadge } from "@/components/ui/stamp-badge"
import { TaskQuickAdd } from "@/features/tasks/components/TaskQuickAdd"
import type { NewTaskInput } from "@/features/tasks/hooks/useTasks"
import type { Tag } from "@/types"

type OnboardingProps = {
  tags: Tag[]
  onQuickAdd: (input: NewTaskInput) => void
  onCreateTag: (name: string) => string | null
}

export function Onboarding({ tags, onQuickAdd, onCreateTag }: OnboardingProps) {
  const today = dayjs().startOf("day").toDate()
  return (
    <div className="flex w-full flex-col gap-1 rounded-xl border border-border bg-card px-6 py-5 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)] md:px-7 md:py-6">
      <p className="pb-2 font-serif text-lg text-heading">使い方は、3つだけ。</p>

      <div className="flex flex-col divide-y divide-border">
        <div className="flex flex-col gap-3 py-2.5">
          <div className="flex flex-wrap items-center gap-3.5">
            <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-sm font-medium text-primary-deep">
              1
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-[15px] font-medium text-foreground">今日やることを書き出す</p>
              <p className="text-[13px] text-muted-foreground">
                タスクは何件でも。ここに書いて Enter を押すだけです。
              </p>
            </div>
          </div>
          <TaskQuickAdd
            tags={tags}
            defaultDueDate={today}
            placeholder="例：提案資料をつくる #仕事 !高"
            onAdd={onQuickAdd}
            onCreateTag={onCreateTag}
            className="md:pl-[46px]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3.5 py-2.5">
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-sm font-medium text-primary-deep">
            2
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-[15px] font-medium text-foreground">取りかかるときに ▶ を押す</p>
            <p className="text-[13px] text-muted-foreground">作業時間が自動で記録されます。</p>
          </div>
          <span className="hidden h-px flex-1 bg-border md:block" />
          <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full border-[1.2px] border-primary-light bg-card text-primary shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
            <Play className="size-2.5 translate-x-0.5" fill="currentColor" strokeWidth={0} />
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 py-2.5">
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-sm font-medium text-primary-deep">
            3
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-[15px] font-medium text-foreground">夜、日報を提出して印を押す</p>
            <p className="text-[13px] text-muted-foreground">完了したタスクは自動でまとまります。</p>
          </div>
          <span className="hidden h-px flex-1 bg-border md:block" />
          <StampBadge variant="submitted" size={36} rotation={8} />
        </div>
      </div>
    </div>
  )
}
