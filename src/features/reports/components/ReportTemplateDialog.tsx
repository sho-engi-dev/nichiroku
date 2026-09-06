import { ChevronDown, ChevronUp, Plus, X } from "lucide-react"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  BUILT_IN_SECTIONS,
  SECTION_LABEL_MAX_LENGTH,
  addSection,
  createSectionId,
  findSectionByKind,
  moveSection,
  removeSection,
  updateSection,
} from "@/features/reports/lib/templateSections"
import { DEFAULT_REPORT_TEMPLATE } from "@/features/settings/lib/settingsConverter"
import type { ReportTemplate, TemplateSection } from "@/types"

type ReportTemplateDialogProps = {
  open: boolean
  template: ReportTemplate
  onOpenChange: (open: boolean) => void
  onSave: (template: ReportTemplate) => void
}

const KIND_NOTE: Record<TemplateSection["kind"], string | null> = {
  tomorrow: "未完了タスクの持ち越し機能つき",
  note: "日報一覧の抜粋・検索に使われます",
  custom: null,
}

const ICON_BUTTON_CLASS =
  "flex size-7 items-center justify-center rounded-md text-muted-foreground-soft hover:bg-accent-soft hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent"

// 日報テンプレートの編集。「やったこと」は固定で、それ以外のセクションを追加・削除・並べ替えできる
export function ReportTemplateDialog({ open, template, onOpenChange, onSave }: ReportTemplateDialogProps) {
  const [draft, setDraft] = useState<ReportTemplate>(template)

  useEffect(() => {
    if (open) setDraft(template)
  }, [open, template])

  const hasTomorrow = findSectionByKind(draft, "tomorrow") !== undefined
  const hasNote = findSectionByKind(draft, "note") !== undefined

  const handleSave = () => {
    onSave({
      doneLabel: draft.doneLabel.trim() || DEFAULT_REPORT_TEMPLATE.doneLabel,
      sections: draft.sections.map((section) => ({
        ...section,
        label: section.label.trim() || "セクション",
      })),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] w-full max-w-[600px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>日報テンプレート</DialogTitle>
          <DialogDescription>
            見出しはすべての日報に反映されます。初期テキストは、これから新しく作る日報にあらかじめ入ります。セクションを消しても、すでに書いた日報の内容は残ります。
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface-muted px-3.5 py-3">
            <Label htmlFor="tpl-done-label" className="text-xs font-normal text-muted-foreground">
              完了タスクが自動で入る欄の見出し（固定）
            </Label>
            <Input
              id="tpl-done-label"
              value={draft.doneLabel}
              maxLength={SECTION_LABEL_MAX_LENGTH}
              onChange={(event) => setDraft((prev) => ({ ...prev, doneLabel: event.target.value }))}
              className="bg-card"
            />
          </div>

          {draft.sections.map((section, index) => (
            <div
              key={section.id}
              className="flex flex-col gap-2 rounded-lg border border-border bg-card px-3.5 py-3"
            >
              <div className="flex items-center gap-1.5">
                <Input
                  value={section.label}
                  maxLength={SECTION_LABEL_MAX_LENGTH}
                  placeholder="見出し"
                  aria-label={`セクション${index + 1}の見出し`}
                  onChange={(event) =>
                    setDraft((prev) => updateSection(prev, section.id, { label: event.target.value }))
                  }
                  className="min-w-0 flex-1"
                />
                <button
                  type="button"
                  aria-label="上へ"
                  disabled={index === 0}
                  onClick={() => setDraft((prev) => moveSection(prev, section.id, -1))}
                  className={ICON_BUTTON_CLASS}
                >
                  <ChevronUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="下へ"
                  disabled={index === draft.sections.length - 1}
                  onClick={() => setDraft((prev) => moveSection(prev, section.id, 1))}
                  className={ICON_BUTTON_CLASS}
                >
                  <ChevronDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`「${section.label || "セクション"}」を削除`}
                  onClick={() => setDraft((prev) => removeSection(prev, section.id))}
                  className={`${ICON_BUTTON_CLASS} hover:text-stamp`}
                >
                  <X className="size-4" />
                </button>
              </div>
              {KIND_NOTE[section.kind] && (
                <p className="text-[11px] text-muted-foreground-soft">{KIND_NOTE[section.kind]}</p>
              )}
              <Textarea
                value={section.defaultText}
                rows={2}
                placeholder="初期テキスト（空でもかまいません）"
                aria-label={`「${section.label || "セクション"}」の初期テキスト`}
                onChange={(event) =>
                  setDraft((prev) => updateSection(prev, section.id, { defaultText: event.target.value }))
                }
                className="min-h-16 resize-none rounded-md border-input bg-background text-sm"
              />
            </div>
          ))}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setDraft((prev) =>
                  addSection(prev, {
                    id: createSectionId(),
                    kind: "custom",
                    label: "",
                    defaultText: "",
                  }),
                )
              }
              className="gap-1 border-input text-[13px] text-primary-deep"
            >
              <Plus className="size-3.5" />
              セクションを追加
            </Button>
            {!hasTomorrow && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraft((prev) => addSection(prev, BUILT_IN_SECTIONS.tomorrow))}
                className="text-[13px] text-muted-foreground"
              >
                「明日やること」を戻す
              </Button>
            )}
            {!hasNote && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDraft((prev) => addSection(prev, BUILT_IN_SECTIONS.note))}
                className="text-[13px] text-muted-foreground"
              >
                「所感」を戻す
              </Button>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            キャンセル
          </Button>
          <Button type="button" onClick={handleSave}>
            保存する
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
