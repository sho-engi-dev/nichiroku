# メール通知＋残機能 実装計画

設計: `docs/superpowers/specs/2026-09-06-email-reminders-and-remaining-features-design.md`

## タスク

- [x] 1. 型・設定変換・`useSettings`・`settingsDoc` ヘルパー（テスト: settingsConverter）
- [x] 2. `lib/date.ts` と calendar / range の週開始対応（テスト: date, calendar）
- [x] 3. クイック追加パーサー・フィルタ／並び替え・検索の純粋関数（テスト: 各）
- [x] 4. `functions/` プロジェクト（reminders / templates のテスト、build 通過）と firebase.json
- [x] 5. ダークパレットと直書き色のトークン置換、グラフ色の CSS 変数化
- [x] 6. 画面配線: 設定3セクション、App の Provider、ReportEditor / useReports のテンプレート反映、
       TasksPage のクイック追加・フィルタ・並び替え、Header / SP の検索、SubmitCalendar / Analytics の週開始
- [x] 7. 検証（2026-09-06: tsc 0 errors / vitest 68 passed / lint clean / build OK / functions build + 8 tests passed）
- [ ] 8. デプロイ準備（ユーザー作業）: Blaze 化 → Gmail アプリパスワード → secrets 登録 → `firebase deploy --only functions`

## 手動確認手順

1. 設定 > 通知 でメールアドレスと時刻を変え、リロード後も保持されること
2. 設定 > 表示 でダークに切り替え → 全画面が暗色になり、リロード後も維持されること
3. 週の開始を日曜にすると、日報カレンダーの先頭列が「日」になり、分析の今週の起点が変わること
4. タスク一覧のクイック追加で `明日 提案資料 #仕事 !高` → 期限明日・仕事タグ・優先度高で作られること
5. ヘッダー検索で2文字以上入力 → タスク・日報の候補が出て、クリックで遷移すること
6. PC のフィルタ「完了」でリスト表示、並び替え「期限順」で列内の順序が変わること
7. Functions デプロイ後: 日報リマインド時刻を数分後に設定して未提出のままにし、メールが届くこと

## デプロイ手順（Functions）

```bash
# 1. Firebase コンソールで nichiroku-bd2c1 を Blaze プランに変更
# 2. Google アカウント > セキュリティ > 2段階認証 > アプリパスワード で「日録」用のパスワードを発行
# 3. シークレット登録（値は対話入力）
npx --yes firebase-tools@latest functions:secrets:set SMTP_USER   # Gmail アドレス
npx --yes firebase-tools@latest functions:secrets:set SMTP_PASS   # アプリパスワード（16文字）
# 4. デプロイ（初回は Cloud Functions / Cloud Scheduler / Artifact Registry の API 有効化を求められる）
npx --yes firebase-tools@latest deploy --only functions
```

アプリのURL（メール内リンク）はコード既定 `https://nichiroku-bd2c1.web.app`。
変える場合は Functions の環境変数 `APP_URL`（Cloud Console の関数設定、または `functions/.env`）で上書きする。

## ブラウザ確認（2026-09-06、Playwright ヘッドレス Chromium / PC 1440・SP 390）

テストアカウント `nichiroku-uxcheck@example.com` で全画面・主要フローを操作し、46枚のスクリーンショットで確認。
見つかった不具合と対処:

- **提出済み日報が下書きで上書きされる**（重大）: ログイン直後の一瞬、各 Provider の `isLoading` が false で
  データが空のため、`ReportDetailPage` が下書きを `setDoc` していた。
  → 全 Provider の `isLoading` を「読み終えた uid」から導出する形に変更し、日報の作成／保存は
  `runTransaction` で「存在すれば更新・無ければ作成」にした。
- タスク編集モーダルが開いた時点のデータで固定され、計測状態が追従しない → モーダルは taskId だけ持ち、表示は最新データから引く。
- 連続提出の印が1日多く表示される → 今日提出済みのときは過去分から今日を除く。
- 12時間表記の環境で時刻入力の「PM」が切れる → 幅を広げた。
- SP のタグ管理で「＋タグを追加」が右にはみ出す → `SettingsRow` の右側を折り返し可能にした。
- SP の今日のタスクでタイトルが1行で切れる → 2行まで折り返し。クイック追加のプレースホルダ／ヒントは SP 用に短縮。
- 作業ログが無い完了タスクに「（0分）」→ 「—」表示に。

テストアカウントは Firebase Auth に残っている（Console > Authentication から削除可）。リマインドは全て OFF にしてある。

## 導線の見直し（2026-09-06、ユーザー指摘「機能が使う場面にあるか」の視点）

- 日報テンプレートを設定から日報画面へ移動: 見出しはクリックでその場編集（`EditableHeading`）、
  本文の下に「この内容をテンプレートに保存／更新／解除」（`TemplateSaveRow`）。設定の該当セクションと
  `TemplateEditor.tsx` は削除。データ（`settings.template`）はそのまま。
- 計測中バーを全ページ共通に: `components/layout/GlobalTimerBar.tsx` を `AppLayout` のヘッダー直下に配置
  （`RunningTimerBar` は `features/tasks/components/` へ移動）。
- ダッシュボードにクイック追加: 「今日のタスク」欄の下とオンボーディングの手順1に `TaskQuickAdd`
  （`defaultDueDate`=今日、日付指定が無ければ今日になる）。
- 日報の「明日へ持ち越す」: 未完了タスクのチップで期限を翌日に変更＋「明日やること」に追記（Undo付き）。
  「すべて持ち越す」も追加。
- 細かい導線: 日報一覧のボタンは提出済みなら「今日の日報を見る」、ヘッダーの「通知」は「リマインド設定」に改名。
- 上記はすべて Playwright で操作確認済み（`uxcheck/check4.cjs` / `check5.cjs`）。

## 日報テンプレートのセクション可変化（2026-09-06）

- データモデル: `ReportTemplate = { doneLabel, sections: TemplateSection[] }`（kind: tomorrow / note / custom）、
  `Report.sections: { id, label, text }[]`（自由セクションの本文。見出しも保存するので、テンプレートから
  消しても提出済み日報の内容は残る）。旧形式（tomorrowLabel 等）は `settingsConverter` が読み込み時に移行。
- 純粋ロジックは `features/reports/lib/templateSections.ts`（追加・削除・並べ替え、本文の対応づけ、
  表示用セクションの解決）に集約し、単体テストあり。
- UI: `ReportTemplateDialog`（追加・削除・↑↓・初期テキスト、消した組み込みを戻す）、
  `ReportSectionBlock`（セクション1つぶん）、`ReportEditor` は id → 本文の map で管理。
- 日報テンプレートの設定場所は日報画面右側の「日報テンプレート」カード（＋各本文下のリンク、見出しの鉛筆）。
- ブラウザ確認済み（`uxcheck/check7.cjs`）。

## 商品レベル仕上げ（2026-09-06）

実装（すべて Playwright で操作確認済み、`uxcheck/check8.cjs`）:
- 期限切れタスクをカンバンの今日列先頭とダッシュボードに表示（`groupTasksForBoard.overdue`、
  `useDashboard.overdueTasks`）。毎日の習慣はサボっても期限切れ扱いにせず「今日」に出す。
- タスク削除は確認ダイアログ → 5秒 Undo（`useTaskRemoval`、`useTasks.restoreTask`）。
- 「やったこと」の追記欄（`Report.doneNote`）、日報の「テキストをコピー」（`reportText.ts`）、
  提出後の「文章を修正する」（スナップショットと提出時刻は維持）。
- 作業ログの修正・削除（Undo付き）・手入力追加（`WorkLogTable`）。
- クイック追加の時刻指定（`HH:mm`）。繰り返しタスク完了時に次回分作成のトースト。
- 日報一覧のカレンダー日付での絞り込み。
- キーボードショートカット: `n` 新しいタスク、`/` 検索（`useGlobalShortcuts`）。
- オフライン: Firestore の永続ローカルキャッシュ（`initializeFirestore` + `persistentLocalCache`）。
- PWA: `public/manifest.webmanifest`、アイコン（`public/icons/`、Playwright で描画）、apple-touch-icon、theme-color。
  ブランドの favicon.svg も差し替え。
- Firebase Hosting へ公開: https://nichiroku-bd2c1.web.app（`firebase.json` の hosting、SPA rewrite、
  assets の長期キャッシュ）。再デプロイは `npm run build && npx --yes firebase-tools@latest deploy --only hosting --non-interactive`。
