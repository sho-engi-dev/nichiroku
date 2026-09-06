# Firestore Reports / Tags Integration Plan（フェーズB ステップ9 完了 → 12 着手）

日付: 2026-09-06
前提: `useTasks` は Firestore 接続済み（2026-08-03 plan）。`useReports` と タグ はモックのまま。

## 状態（2026-09-06）

- [x] 1〜4 すべて実装済み（型チェック・単体テスト・lint・本番ビルド通過）。
- [ ] Security Rules のデプロイ（`firebase deploy --only firestore:rules`。CLI 未導入のため手動）。
- [ ] 実アカウントでの手動確認（下記「手動確認手順」）。

## ゴール

1. `useReports` をモックから Firestore（`users/{uid}/reports/{YYYY-MM-DD}`）へ差し替える。
   - 日報オープン時に完了タスクを引き込み（スナップショット）、draft の間は `done[]` を同期する。
   - 提出で `status: "submitted"` + `submittedAt` を確定。以後はタスク変更に追従しない。
   - 公開インターフェース（`data / isLoading / error / retry / getReport / ensureReport /
     updateReport / toggleDoneIncluded / submitReport / deleteReport`）は変更しない。
2. タグを Firestore（`users/{uid}/tags/{tagId}`）へ。`useTags` を新設し `mockTags` の参照を全て置換。
   新規登録（メール／Google の初回）で既定タグ「仕事・学習・生活」を投入する。
3. Security Rules（`firestore.rules`）と `firebase.json` をリポジトリに置く（デプロイは CLI から手動）。
4. ステップ12 の着手: カンバン D&D（`@dnd-kit/core`）／繰り返しタスクの次回作成／習慣ドットの実データ化。

## ファイル構成

- Create `src/features/reports/lib/doneSnapshots.ts`（+ test）
  `buildDoneSnapshots` / `mergeDoneSnapshots` / `areDoneSnapshotsEqual` … 純粋関数
- Create `src/features/reports/lib/reportConverter.ts`（+ test）
  `reportFromFirestore` / `reportToCreatePayload` / `reportToUpdatePayload`
- Modify `src/features/reports/hooks/useReports.tsx` … `onSnapshot` 購読＋書き込み
- Create `src/features/tasks/hooks/useTags.tsx` … `TagsProvider` / `useTags`
- Create `src/features/auth/lib/defaultTags.ts` … `DEFAULT_TAGS` / `seedDefaultTags`
- Modify `src/hooks/useAuth.tsx` … 新規登録・Google初回ログインで既定タグ投入
- Modify `mockTags` 参照箇所（TasksPage / TaskDetailPage / DashboardPage / useAnalytics /
  useDataExport / TagManager）→ `useTags()`
- Modify `src/features/tasks/hooks/useTasks.tsx` … `detachTag`（タグ削除時にタスクから外す）、
  繰り返しタスク完了時の次回タスク作成
- Create `src/features/tasks/lib/recurrence.ts`（+ test）… `nextOccurrenceDate`
- Create `src/features/dashboard/lib/habits.ts`（+ test）… 習慣の直近7日・連続日数
- Create `src/features/tasks/components/DraggableTaskCard.tsx`、Modify `KanbanBoard` / `TaskColumn`
- Create `firestore.rules` / `firebase.json` / `.firebaserc` / `firestore.indexes.json`
- Delete `src/mocks/*`（フェーズA専用）、`src/lib/mockAsync.ts`

## 設計メモ

- draft 同期: `tasks` または `reports` が変わるたび、draft の各日報について
  `merge(report.done, build(tasks, date))` を計算し、差分があるときだけ `updateDoc`。
  `onSnapshot` で戻ってきた値は計算結果と一致するので書き込みループは起きない。
  タスク購読が未完了／エラー中は同期しない（`done[]` を空で上書きしないため）。
- `ensureReport` は `runTransaction` で「存在しなければ作成」。未来日は作成しない。
- タグ削除は Undo（5秒）付き。Undo 期限が切れた時点で、そのタグIDをタスクから外す。
- 繰り返しタスク: 完了へ遷移したとき同一内容で次回分（`dueDate` を進めた todo）を同じバッチで作成。
  完了済みタスク自体は日報のスナップショット元として残す。
- 習慣の履歴: 同じタイトルの daily タスクの完了日から直近7日のドットと「n日連続／n日お休み」を導出。

## 追加で実装したもの

- 日報の削除（Dialog 確認 → Undo 付きトースト）、提出時のスタンプ演出、未来日の日報作成ガード
- JSON インポート（`src/features/settings/lib/importSchema.ts` で zod 検証 → 確認ダイアログ → バッチ書き込み）
- アカウント設定の実接続（名前変更 / メール変更は `verifyBeforeUpdateEmail` / パスワード変更。いずれも再認証つき）

## 手動確認手順

1. `npm run dev` → 新規登録（メール）→ 設定 > タグ管理 に「仕事・学習・生活」が入っていること
2. タスクを追加 → 完了 → 日報を開くと「やったこと」に自動で入ること → 提出 → ダッシュボードの連続提出が 1 になること
3. タスク一覧でカードを列間ドラッグ → 期限が変わること（今後列へは日付ダイアログ）
4. 繰り返し「毎日」のタスクを完了 → 翌日分が自動で作られ、ダッシュボードの習慣ドットが更新されること
5. 設定 > データ でエクスポート → インポート（同じファイル）で件数どおり取り込まれること
