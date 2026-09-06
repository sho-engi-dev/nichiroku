import { EditableHeading } from "@/features/reports/components/EditableHeading"
import { TemplateSaveRow } from "@/features/reports/components/TemplateSaveRow"
import type { DisplaySection } from "@/features/reports/lib/templateSections"
import type { Task } from "@/types"

type ReportSectionBlockProps = {
  section: DisplaySection
  text: string
  isSubmitted: boolean
  /** テンプレートに存在するセクションだけ見出し編集・テンプレート保存ができる */
  isInTemplate: boolean
  templateDefaultText: string
  onChangeText: (text: string) => void
  onRename: (label: string) => void
  onSaveTemplate: (text: string) => void
  onClearTemplate: () => void
  onEditTemplate: () => void
  /** tomorrow セクションだけ: 持ち越せる未完了タスク */
  carryOverTasks?: Task[]
  carryOverDateLabel?: string
  onCarryOver?: (tasks: Task[]) => void
}

const DESCRIPTION: Record<DisplaySection["kind"], string | null> = {
  tomorrow: "未完了のタスクは、期限を翌日に変えてここに引き継げます",
  note: "うまくいったこと・つまずいたことをひとことでも",
  custom: null,
}

const PLACEHOLDER: Record<DisplaySection["kind"], string> = {
  tomorrow: "明日やることを入力…",
  note: "今日を振り返って…",
  custom: "入力…",
}

// 日報の自由記述セクション1つぶん（見出し・本文・持ち越し・テンプレート行）
export function ReportSectionBlock({
  section,
  text,
  isSubmitted,
  isInTemplate,
  templateDefaultText,
  onChangeText,
  onRename,
  onSaveTemplate,
  onClearTemplate,
  onEditTemplate,
  carryOverTasks = [],
  carryOverDateLabel = "",
  onCarryOver,
}: ReportSectionBlockProps) {
  const description = DESCRIPTION[section.kind]
  const showCarryOver = !isSubmitted && section.kind === "tomorrow" && carryOverTasks.length > 0

  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {isInTemplate ? (
          <EditableHeading value={section.label} fallback={section.label} onSave={onRename} />
        ) : (
          <h2 className="text-[15px] font-medium text-foreground">{section.label}</h2>
        )}
        {!isSubmitted && description && (
          <p className="text-xs text-muted-foreground-soft">{description}</p>
        )}
      </div>
      <div className="flex flex-col gap-2.5 rounded-lg border border-input bg-card px-4 py-3 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
        {isSubmitted ? (
          <p className="whitespace-pre-line break-words text-sm text-foreground">{text || "（未入力）"}</p>
        ) : (
          <textarea
            value={text}
            onChange={(event) => onChangeText(event.target.value)}
            placeholder={section.kind === "custom" ? `${section.label}を入力…` : PLACEHOLDER[section.kind]}
            rows={section.kind === "note" ? 3 : 2}
            aria-label={section.label}
            className="w-full resize-none bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground-soft"
          />
        )}
        {showCarryOver && onCarryOver && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="shrink-0 text-xs text-muted-foreground-soft">{carryOverDateLabel}へ持ち越す：</span>
            {carryOverTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => onCarryOver([task])}
                title="期限を翌日に変えて、ここに追記します"
                className="max-w-full truncate rounded-full border border-input px-2.5 py-[3px] text-xs text-muted-foreground hover:bg-accent-soft"
              >
                → {task.title}
              </button>
            ))}
            {carryOverTasks.length >= 2 && (
              <button
                type="button"
                onClick={() => onCarryOver(carryOverTasks)}
                className="rounded-full bg-accent-soft px-2.5 py-[3px] text-xs font-medium text-primary-deep hover:bg-accent-soft/80"
              >
                すべて持ち越す
              </button>
            )}
          </div>
        )}
      </div>
      {isInTemplate && (
        <TemplateSaveRow
          text={text}
          template={templateDefaultText}
          onSave={onSaveTemplate}
          onClear={onClearTemplate}
          onEdit={onEditTemplate}
        />
      )}
    </section>
  )
}
