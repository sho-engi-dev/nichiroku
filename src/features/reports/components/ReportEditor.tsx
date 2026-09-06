import dayjs from "dayjs"
import { Copy, LayoutTemplate, PencilLine, Trash2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { StampBadge } from "@/components/ui/stamp-badge"
import { EditableHeading } from "@/features/reports/components/EditableHeading"
import { ReportSectionBlock } from "@/features/reports/components/ReportSectionBlock"
import { ReportTemplateDialog } from "@/features/reports/components/ReportTemplateDialog"
import { useReports } from "@/features/reports/hooks/useReports"
import { useStreak } from "@/features/reports/hooks/useStreak"
import { buildReportText } from "@/features/reports/lib/reportText"
import {
  DONE_NOTE_ID,
  areTextsEqual,
  reportPatchFromTexts,
  sectionsForDisplay,
  textsFromReport,
  updateSection,
} from "@/features/reports/lib/templateSections"
import { useSettings } from "@/features/settings/hooks/useSettings"
import { DEFAULT_REPORT_TEMPLATE } from "@/features/settings/lib/settingsConverter"
import { useTasks } from "@/features/tasks/hooks/useTasks"
import { formatDuration, formatDurationJa } from "@/features/tasks/lib/formatters"
import { cn } from "@/lib/utils"
import type { Report, ReportTemplate, Task } from "@/types"

const WEEKDAY_BY_INDEX = ["日", "月", "火", "水", "木", "金", "土"]
const AUTOSAVE_DEBOUNCE_MS = 3000
const UNDO_DURATION_MS = 5000

export function ReportEditor({ report }: { report: Report }) {
  const navigate = useNavigate()
  const { data: tasks, updateTask } = useTasks()
  const { updateReport, toggleDoneIncluded, submitReport, deleteReport, restoreReport, hasReport } =
    useReports()
  const { nextStreak } = useStreak()
  const { settings, updateSettings } = useSettings()
  const template = settings.template

  // セクションごとの本文（id → text）。組み込みは report.tomorrow / note、自由は report.sections に保存される
  const [texts, setTexts] = useState<Record<string, string>>(() => textsFromReport(report, template))
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
  const [justSubmitted, setJustSubmitted] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  // 提出済みでも文章だけは直せる（完了タスクのスナップショットと提出時刻は変えない）
  const [isRevising, setIsRevising] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const isSubmitted = report.status === "submitted"
  const isLocked = isSubmitted && !isRevising
  const date = dayjs(report.date)
  const weekday = WEEKDAY_BY_INDEX[date.day()]
  const savedTexts = textsFromReport(report, template)

  useEffect(() => {
    setTexts(textsFromReport(report, template))
    setLastSavedAt(null)
    setJustSubmitted(false)
    setIsRevising(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report.id])

  // テンプレートにセクションが増えたら、その本文欄を用意する
  useEffect(() => {
    setTexts((prev) => {
      const next = { ...prev }
      for (const section of template.sections) {
        if (!(section.id in next)) next[section.id] = savedTexts[section.id] ?? ""
      }
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template])

  // 下書きは3秒 debounce で自動保存する
  useEffect(() => {
    if (isSubmitted) return
    if (areTextsEqual(texts, savedTexts)) return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      updateReport(report.id, reportPatchFromTexts(texts, report, template))
      setLastSavedAt(new Date())
    }, AUTOSAVE_DEBOUNCE_MS)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texts, report, template, isSubmitted, updateReport])

  const includedDone = report.done.filter((d) => d.included)
  const totalMs = includedDone.reduce((sum, d) => sum + (d.totalDurationMs ?? 0), 0)

  const incompleteTodayTasks = tasks.filter(
    (t) => t.status !== "done" && t.dueDate && dayjs(t.dueDate).isSame(date, "day"),
  )
  const nextDay = date.add(1, "day")

  const setText = (sectionId: string, text: string) =>
    setTexts((prev) => ({ ...prev, [sectionId]: text }))

  // 未完了タスクを翌日へ持ち越す：期限を翌日に変えて「明日やること」にも追記する
  const carryOver = (sectionId: string, targets: Task[]) => {
    if (targets.length === 0) return
    const previous = targets.map((task) => ({ id: task.id, dueDate: task.dueDate }))
    for (const task of targets) {
      const time = task.dueDate ? dayjs(task.dueDate) : nextDay
      updateTask(task.id, { dueDate: nextDay.hour(time.hour()).minute(time.minute()).toDate() })
    }
    const lines = targets.map((task) => `・${task.title}`).join("\n")
    setTexts((prev) => ({ ...prev, [sectionId]: prev[sectionId] ? `${prev[sectionId]}\n${lines}` : lines }))
    toast(
      targets.length === 1
        ? `「${targets[0].title}」を${nextDay.format("M/D")}に持ち越しました`
        : `${targets.length}件を${nextDay.format("M/D")}に持ち越しました`,
      {
        duration: UNDO_DURATION_MS,
        action: {
          label: "元に戻す",
          onClick: () => {
            for (const { id, dueDate } of previous) updateTask(id, { dueDate })
          },
        },
      },
    )
  }

  const saveRevision = () => {
    updateReport(report.id, reportPatchFromTexts(texts, report, template))
    setIsRevising(false)
    toast("日報の文章を修正しました")
  }

  const cancelRevision = () => {
    setTexts(textsFromReport(report, template))
    setIsRevising(false)
  }

  const copyAsText = async () => {
    const current: Report = { ...report, ...reportPatchFromTexts(texts, report, template) }
    try {
      await navigator.clipboard.writeText(buildReportText(current, template))
      toast("日報のテキストをコピーしました")
    } catch {
      toast.error("コピーできませんでした")
    }
  }

  const saveTemplate = (next: Partial<ReportTemplate>, message: string) => {
    updateSettings({ template: next })
    toast(message)
  }

  const renameSection = (sectionId: string, label: string) =>
    saveTemplate(updateSection(template, sectionId, { label }), "見出しを変更しました")

  const setSectionDefault = (sectionId: string, defaultText: string) =>
    saveTemplate(
      updateSection(template, sectionId, { defaultText }),
      defaultText ? "テンプレートに保存しました。新しい日報から使われます" : "テンプレートを解除しました",
    )

  // 提出＝この時点の内容を1回の書き込みで確定する（自動保存の待ちはキャンセル）
  const handleSubmit = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    submitReport(report.id, reportPatchFromTexts(texts, report, template))
    setJustSubmitted(true)
    toast.success(`日報を提出しました。連続${nextStreak}日目の印を押しました。`)
  }

  const confirmDelete = () => {
    const removed = report
    setDeleteOpen(false)
    deleteReport(removed.id)
    navigate("/reports")
    toast("削除しました", {
      duration: UNDO_DURATION_MS,
      action: { label: "元に戻す", onClick: () => restoreReport(removed) },
    })
  }

  const templateSectionIds = new Set(template.sections.map((section) => section.id))
  const displaySections = sectionsForDisplay(report, template)

  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-4 py-6 md:px-10 md:py-8">
      <div className="flex items-center justify-between md:hidden">
        <Link to="/reports" className="text-sm text-muted-foreground-soft">
          〈 日報
        </Link>
        {!isSubmitted && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground-soft">
            <span className="size-1.5 rounded-full bg-primary" />
            自動保存 {lastSavedAt && dayjs(lastSavedAt).format("HH:mm")}
          </span>
        )}
      </div>

      <div className="hidden items-end gap-3 md:flex">
        <div className="flex flex-col gap-1">
          <p className="text-[13px] tracking-[1px] text-muted-foreground-soft">
            {isSubmitted ? "日報" : "日報を書く"}
          </p>
          <p className="font-serif text-[28px] text-heading">
            {date.format("M月D日")} {weekday}曜日
          </p>
        </div>
        <span className="h-px flex-1 bg-border" />
        {!isSubmitted && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground-soft">
            <span className="size-1.5 rounded-full bg-primary" />
            {lastSavedAt ? "下書きを自動保存しました" : "3秒止まると自動保存します"}
            {lastSavedAt && <span className="font-mono">{dayjs(lastSavedAt).format("HH:mm")}</span>}
          </span>
        )}
      </div>
      <p className="font-serif text-2xl text-heading md:hidden">
        {date.format("M月D日")} {weekday}曜日
      </p>

      <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <EditableHeading
                value={template.doneLabel}
                fallback={DEFAULT_REPORT_TEMPLATE.doneLabel}
                onSave={(value) => saveTemplate({ doneLabel: value }, "見出しを変更しました")}
              />
              <p className="text-xs text-muted-foreground-soft">
                {isSubmitted
                  ? "提出時点の内容で確定しています"
                  : "完了タスクを自動で引き込みます。チェックを外すと日報から除外されます"}
              </p>
            </div>
            <div className="flex flex-col rounded-lg border border-input bg-card px-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
              {report.done.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground-soft">
                  この日に完了したタスクはまだありません。
                </p>
              ) : (
                report.done.map((snap) => (
                  <div
                    key={snap.taskId}
                    className="flex items-center gap-2.5 border-b border-border py-2.5 last:border-b-0"
                  >
                    <Checkbox
                      checked={snap.included}
                      disabled={isSubmitted}
                      onCheckedChange={() => toggleDoneIncluded(report.id, snap.taskId)}
                    />
                    <p
                      className={cn(
                        "min-w-0 break-words text-sm",
                        snap.included ? "text-foreground" : "text-muted-foreground-soft line-through",
                      )}
                    >
                      {snap.title}
                    </p>
                    <span className="h-px min-w-4 flex-1 bg-border" />
                    <span className="shrink-0 text-[13px] text-muted-foreground">
                      {snap.totalDurationMs !== null ? `（${formatDurationJa(snap.totalDurationMs)}）` : "—"}
                    </span>
                  </div>
                ))
              )}
              {isLocked ? (
                (texts[DONE_NOTE_ID] ?? "").trim() && (
                  <p className="whitespace-pre-line break-words border-t border-border py-2.5 text-sm text-foreground">
                    {texts[DONE_NOTE_ID]}
                  </p>
                )
              ) : (
                <textarea
                  value={texts[DONE_NOTE_ID] ?? ""}
                  onChange={(event) => setText(DONE_NOTE_ID, event.target.value)}
                  placeholder="タスクにしていない作業があれば追記…（例：電話対応 2件）"
                  rows={1}
                  aria-label="やったことの追記"
                  className="w-full resize-none border-t border-border bg-transparent py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground-soft"
                />
              )}
            </div>
          </section>

          {displaySections.map((section) => {
            const isInTemplate = templateSectionIds.has(section.id)
            const templateSection = template.sections.find((item) => item.id === section.id)
            return (
              <ReportSectionBlock
                key={section.id}
                section={section}
                text={isLocked ? section.text : (texts[section.id] ?? "")}
                isSubmitted={isLocked}
                isInTemplate={isInTemplate}
                templateDefaultText={templateSection?.defaultText ?? ""}
                onChangeText={(text) => setText(section.id, text)}
                onRename={(label) => renameSection(section.id, label)}
                onSaveTemplate={(text) => setSectionDefault(section.id, text)}
                onClearTemplate={() => setSectionDefault(section.id, "")}
                onEditTemplate={() => setTemplateOpen(true)}
                carryOverTasks={incompleteTodayTasks}
                carryOverDateLabel={nextDay.format("M/D")}
                onCarryOver={(targets) => carryOver(section.id, targets)}
              />
            )
          })}
        </div>

        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-2.5 rounded-[10px] border border-border bg-card px-4.5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
            <p className="text-sm text-muted-foreground">この日の記録</p>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="text-muted-foreground">日報に載せる完了タスク</span>
              <span className="h-px flex-1 bg-border" />
              <span className="shrink-0 font-medium text-foreground">{includedDone.length}件</span>
            </div>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="text-muted-foreground">作業時間の合計</span>
              <span className="h-px flex-1 bg-border" />
              <span className="shrink-0 font-mono font-medium text-primary-deep">{formatDuration(totalMs)}</span>
            </div>
          </div>

          {isSubmitted ? (
            <div className="flex flex-col gap-3 rounded-[10px] bg-accent-soft px-4.5 py-4">
              <div className="flex items-center gap-3">
                <StampBadge
                  variant="submitted"
                  size={36}
                  rotation={4}
                  className={cn(justSubmitted && "animate-in zoom-in-50 fade-in duration-700")}
                />
                <p className="text-[13px] text-primary-deep">
                  {report.submittedAt && dayjs(report.submittedAt).format("HH:mm")} に提出済みです。
                </p>
              </div>
              {isRevising ? (
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" onClick={cancelRevision} className="h-8 flex-1 text-xs">
                    キャンセル
                  </Button>
                  <Button type="button" onClick={saveRevision} className="h-8 flex-1 text-xs">
                    修正を保存
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRevising(true)}
                  className="flex items-center gap-1.5 self-start text-xs text-primary-deep hover:underline"
                >
                  <PencilLine className="size-3.5" />
                  文章を修正する（完了タスクの記録はそのまま）
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-[10px] border border-border bg-card px-4.5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
              <p className="text-xs text-muted-foreground-soft">
                提出するとこの時点の内容がスナップショット保存され、{nextStreak}日目の印が押されます。
              </p>
              <Button
                type="button"
                onClick={handleSubmit}
                className="h-[42px] w-full rounded-[6px] bg-primary text-[15px] font-medium text-primary-foreground hover:bg-primary/90"
              >
                日報を提出する
              </Button>
              <div className="flex items-center gap-2.5">
                <StampBadge variant="today" size={36} />
                <p className="text-xs text-stamp">連続 {nextStreak}日目まであと一歩</p>
              </div>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={copyAsText}
            className="h-9 w-full gap-1.5 rounded-[6px] border-input text-[13px] text-primary-deep"
          >
            <Copy className="size-3.5" />
            テキストをコピー
          </Button>

          <div className="flex flex-col gap-2.5 rounded-[10px] border border-border bg-card px-4.5 py-4 shadow-[0px_2px_6px_0px_rgba(61,74,92,0.08)]">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="size-4 shrink-0 text-primary" />
              <p className="text-sm font-medium text-foreground">日報テンプレート</p>
            </div>
            <p className="text-xs text-muted-foreground">
              セクションの追加・削除・並べ替えと、新しい日報に最初から入れておく文章を決められます。見出しは直接クリックしても変えられます。
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setTemplateOpen(true)}
              className="h-9 w-full rounded-[6px] border-input text-[13px] text-primary-deep"
            >
              テンプレートを編集
            </Button>
          </div>

          {hasReport(report.id) && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="flex items-center justify-center gap-1.5 py-1 text-xs text-muted-foreground-soft hover:text-stamp"
            >
              <Trash2 className="size-3.5" />
              この日報を削除
            </button>
          )}
        </div>
      </div>

      <ReportTemplateDialog
        open={templateOpen}
        template={template}
        onOpenChange={setTemplateOpen}
        onSave={(next) => saveTemplate(next, "テンプレートを保存しました")}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>日報を削除しますか？</DialogTitle>
            <DialogDescription>
              {date.format("M月D日")}の日報を削除します。提出の記録も消え、連続日数に影響します。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
              キャンセル
            </Button>
            <Button type="button" variant="destructive" onClick={confirmDelete}>
              削除する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
