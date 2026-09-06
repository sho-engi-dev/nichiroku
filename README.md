# 日録（NICHIROKU）

個人用の「タスク管理 ＋ 日報」アプリ。**その日に完了したタスクが、日報に自動で流れ込む**ことが最大の価値です。
日報の手入力をほぼゼロにし、連続提出のストリークと朱印スタンプで振り返りが続く仕組みを作ります。

公開URL: https://nichiroku-bd2c1.web.app

## 主な機能

- **タスク**: 3列カンバン（今日／今後／期限なし）、列間ドラッグで期限変更、クイック追加（`明日 提案資料 #仕事 !高` / `18:00`）、
  作業時間の計測（同時1件・全ページ共通バー）、作業ログの修正、繰り返しと習慣、サブタスク、タグ
- **日報**: 完了タスクの自動引き込み → 提出でスナップショット確定、下書き自動保存、未完了タスクの翌日持ち越し、
  セクションを増減できるテンプレート、提出カレンダーとストリーク、テキストコピー
- **ダッシュボード**: 今日の進み具合・作業時間・連続提出、期限切れ、習慣の7日ドット、推移グラフ
- **ふりかえり**: 完了率、タグ別／タスク別の作業時間
- **設定**: メールリマインド（日報・期限・習慣）、ダークモード、週の開始曜日、タグ管理、JSON エクスポート／インポート
- 検索（タスク・日報横断）、キーボードショートカット（`n` 新規タスク、`/` 検索）、オフライン対応、PWA

## 技術スタック

- React 19 + TypeScript（Vite）、Tailwind CSS v4、shadcn/ui、react-router-dom、react-hook-form + zod、dayjs、chart.js、@dnd-kit/core
- Firebase: Authentication（メール／Google）、Cloud Firestore、Security Rules、Cloud Functions（メールリマインド）、Hosting
- テスト: vitest（純粋ロジックの単体テスト）、Playwright（手動確認用スクリプト）

設計の要点:

- データアクセスは必ずカスタムフック（`useTasks` / `useReports` / `useTags` / `useSettings`）経由。コンポーネントはフックの戻り値だけを見る
- Firestore には `Timestamp`、アプリ内は `Date`。変換はフック（converter）内で完結させる
- Firestore を使う画面は、ローディング・エラー・空状態を必ず実装する
- 型は `src/types/index.ts` を唯一の起点にし、`any` は使わない

## セットアップ

```bash
npm install
cp .env.example .env   # Firebase の設定値を入れる（VITE_FIREBASE_*）
npm run dev
```

`.env` に必要な値: `VITE_FIREBASE_API_KEY` / `VITE_FIREBASE_AUTH_DOMAIN` / `VITE_FIREBASE_PROJECT_ID` /
`VITE_FIREBASE_STORAGE_BUCKET` / `VITE_FIREBASE_MESSAGING_SENDER_ID` / `VITE_FIREBASE_APP_ID`

## 検証コマンド

```bash
npx tsc -b        # 型チェック
npx vitest run    # 単体テスト
npm run lint      # oxlint
npm run build     # 本番ビルド
```

## デプロイ

```bash
# Firestore Security Rules
npx firebase-tools deploy --only firestore:rules
# Cloud Functions（初回は functions:secrets:set SMTP_USER / SMTP_PASS が必要）
npx firebase-tools deploy --only functions
# Hosting
npm run build && npx firebase-tools deploy --only hosting
```

## Firestore 構造

```
users/{userId}/
  tasks/{taskId}
  reports/{YYYY-MM-DD}
  tags/{tagId}
  settings/preferences        ← 通知・表示・日報テンプレート
  settings/notificationState  ← リマインドの送信済み記録（Functions が書く）
```

## ドキュメント

- 設計・計画: `docs/superpowers/specs/`, `docs/superpowers/plans/`
