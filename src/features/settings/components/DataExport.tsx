import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useDataExport } from "@/features/settings/hooks/useDataExport"
import { SettingsRow } from "@/features/settings/components/SettingsRow"
import { SettingsSection } from "@/features/settings/components/SettingsSection"

export function DataExport() {
  const { handleExport, handleImport, pendingImport, confirmImport, cancelImport, isImporting } =
    useDataExport()

  return (
    <SettingsSection title="データ">
      <SettingsRow label="エクスポート／インポート" description="タスクと日報のデータを書き出し・読み込みできます">
        <Button type="button" variant="outline" onClick={handleExport}>
          エクスポート（JSON）
        </Button>
        <Button type="button" variant="outline" onClick={handleImport} disabled={isImporting}>
          インポート
        </Button>
      </SettingsRow>

      <Dialog open={pendingImport !== null} onOpenChange={(open) => !open && !isImporting && cancelImport()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>データを取り込みますか？</DialogTitle>
            <DialogDescription>
              タスク{pendingImport?.tasks.length ?? 0}件・日報{pendingImport?.reports.length ?? 0}件・タグ
              {pendingImport?.tags.length ?? 0}件を取り込みます。同じIDのデータは上書きされます。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={cancelImport} disabled={isImporting}>
              キャンセル
            </Button>
            <Button type="button" onClick={confirmImport} disabled={isImporting}>
              {isImporting ? "取り込み中…" : "取り込む"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingsSection>
  )
}
