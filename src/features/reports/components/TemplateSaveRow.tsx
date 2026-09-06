type TemplateSaveRowProps = {
  /** いま書かれている本文 */
  text: string
  /** 保存済みのテンプレート（初期テキスト） */
  template: string
  onSave: (text: string) => void
  onClear: () => void
  onEdit: () => void
}

// 本文の下の小さな行。書いた内容をそのままテンプレートにできる。空のときは編集ダイアログへ誘導する
export function TemplateSaveRow({ text, template, onSave, onClear, onEdit }: TemplateSaveRowProps) {
  const hasTemplate = template.trim().length > 0
  const canSave = text.trim().length > 0 && text.trim() !== template.trim()

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-muted-foreground-soft">
      <span>{hasTemplate ? "テンプレート設定済み（新しい日報に自動で入ります）" : "テンプレート未設定"}</span>
      {canSave ? (
        <button type="button" onClick={() => onSave(text)} className="text-primary-deep hover:underline">
          {hasTemplate ? "この内容でテンプレートを更新" : "この内容をテンプレートにする"}
        </button>
      ) : (
        <button type="button" onClick={onEdit} className="text-primary-deep hover:underline">
          テンプレートを編集
        </button>
      )}
      {hasTemplate && (
        <button type="button" onClick={onClear} className="hover:text-stamp hover:underline">
          解除
        </button>
      )}
    </div>
  )
}
