# メール通知＋残機能 設計（フェーズB ステップ12 完了分）

日付: 2026-09-06
対象: CLAUDE.md で未実装だった 8 項目。通知は「メールで届く」形にする（ユーザー決定）。

## 1. 設定の永続化

- Firestore: `users/{uid}/settings/preferences`（1ドキュメント）
  ```
  notifications: { email, timeZone, reportReminderEnabled, reportReminderTime("HH:mm"),
                   dueReminderEnabled, dueReminderTime("HH:mm"), habitNudgeEnabled }
  display:       { theme: "light"|"dark", weekStart: "monday"|"sunday" }
  template:      { doneLabel, tomorrowLabel, noteLabel, tomorrowDefault, noteDefault }
  updatedAt
  ```
- `useSettings`（Provider）が購読し、`updateSettings(patch)` は `setDoc(..., { merge: true })`。
  未作成のときは既定値（`DEFAULT_SETTINGS`）。変換は `settingsConverter.ts`（単体テスト）。
- 既存の Security Rules（`users/{userId}/{document=**}`）の範囲内。
- Provider 順: Auth → Settings → Tasks → Tags → Reports。

## 2. メール通知（Cloud Functions 第2世代 + Gmail SMTP）

- `functions/`（TypeScript / Node 22 / firebase-functions v6 / firebase-admin / nodemailer）。
- `sendReminders`: `onSchedule("every 15 minutes", timeZone: Asia/Tokyo, region: asia-northeast1)`。
  全ユーザーの `settings/preferences` を collectionGroup で取得し、ユーザーごとに判定→送信。
- 送信条件（ユーザーのタイムゾーンで判定。15分の窓に入っていれば対象）:
  - 日報リマインド: `reportReminderTime` の窓内 かつ その日の日報が未提出。今日完了した件数と日報URL。
  - 期限リマインド: `dueReminderTime` の窓内 かつ 翌日期限の未完了タスクが1件以上。一覧を本文に。
  - 習慣の声かけ: 09:00 の窓内。daily の繰り返しタスクをタイトルで束ね、最終完了から3日以上空いた習慣があれば1通。
    同じ習慣は前回送信から3日空けて再送。
- 二重送信防止: `users/{uid}/settings/notificationState`
  `{ reportSentFor: "YYYY-MM-DD", dueSentFor: "YYYY-MM-DD", habitNudgeSentFor: { [title]: "YYYY-MM-DD" } }`
- 送信先: `notifications.email`、空なら Auth のメールアドレス。差出人: `SMTP_USER`。
- シークレット: `SMTP_USER` / `SMTP_PASS`（`firebase functions:secrets:set`）。パラメータ: `APP_URL`（既定 `https://nichiroku-bd2c1.web.app`）。
- 判定ロジック（`reminders.ts`）とメール本文（`templates.ts`）は純粋関数にし、vitest で単体テスト。
- 前提: Blaze プラン。Cloud Scheduler は 3 ジョブまで無料、Functions も無料枠内の想定。

## 3. クイック追加

- `useQuickAddParser.ts`: 純粋関数 `parseQuickAdd(input, now)` → `{ title, dueDate, priority, tagNames }`。
  `今日/明日/来週/M/D` → 期限、`#タグ名` → タグ、`!高/!中/!低` → 優先度、残りがタイトル。
- `TaskQuickAdd.tsx`: 1行入力＋Enterで追加（連続入力）。入力中に解釈をチップで表示。
  `#タグ` は既存タグ名に一致すれば付与、無ければ `useTags.addTag` で作成して付与。

## 4. 検索

- `features/search/lib/search.ts`: `searchAll(query, tasks, reports)`。2文字以上、NFKC 正規化＋小文字化で部分一致。
  タスク: タイトル・メモ。日報: 所感・明日やること・完了タスク名・日付（`M月D日` / `YYYY-MM-DD`）。
- `SearchBox.tsx`: ヘッダー（lg 以上）の入力＋候補ポップオーバー。SP は上部バーの検索アイコン → Dialog。

## 5. 並び替え・フィルタ

- `taskFilters.ts`: `filterTasks(tasks, filter)` / `sortTasks(tasks, sort)` / `groupDoneByDate(tasks)`。
- PC: タスク一覧ヘッダーにフィルタタブと並び替え Select。「完了」はカンバンではなく完了日ごとのリスト。
- SP: 既存のフィルタタブを共通ロジックに置き換え、並び替えを追加。

## 6. ダークモード

- `DisplaySettings` の切替 → `useTheme().setTheme` ＋ `updateSettings({ display: { theme } })`。
  `SettingsProvider` が読み込み時に `setTheme` を適用する。
- `index.css` に `.dark { ... }` の暗色パレットを追加。直書き色はトークンに置換
  （`#33445a` → `text-heading`、`#eef1ee` → `bg-surface-muted`、`#e6e9e5` → `border-border`）。
  グラフの色は描画時に CSS 変数から読む。

## 7. 週の開始曜日

- `lib/date.ts` の `startOfWeek(date, weekStart)` / `weekdayLabels(weekStart)` を、提出カレンダーと分析の「今週」で使う。

## 8. 日報テンプレート

- 見出し名は `ReportEditor` に即時反映。`tomorrowDefault` / `noteDefault` は `useReports.buildFreshDraft` で
  新規下書きの初期値として使う（既存の日報は変えない）。

## テスト方針

- 純粋関数（converter / parser / filters / search / date / reminders / templates）は vitest。
- Firebase 呼び出しは手動確認（手順は plan に記載）。
