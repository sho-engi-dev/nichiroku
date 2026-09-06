# Firebase Authentication 接続設計（フェーズB-8: 認証部分）

日付: 2026-08-03
対象: CLAUDE.md「作る順番」フェーズB ステップ8のうち Authentication 部分
（Firestore接続・既定タグ投入・Security Rulesデプロイはステップ9に先送り）

## 背景・スコープ

フェーズAでモックの認証UI（LoginForm / SignupForm / ResetPasswordForm /
GoogleAuthButton / AccountSettingsのログアウトボタン）は実装済み。
Firebase Console 側では以下を設定済み：

- プロジェクト: `nichiroku-bd2c1`（公開名「日録」）
- Authentication: メール/パスワード、Google サインインを有効化
- Web アプリ登録済み、SDK設定値取得済み

このドキュメントは、上記フォームを実際の Firebase Authentication に接続する
実装範囲を定める。

**含める**:
- Firebase Auth SDK 初期化
- 認証状態の購読フック（`useAuth`）
- 未ログイン時のルートガード（`PrivateRoute`）
- Login / Signup / ResetPassword フォームの接続
- AccountSettings のログアウトのみ接続
- AppLayout の表示名をハードコードから実ユーザー情報に置き換え

**含めない**（合意により後続タスクへ）:
- Firestore 接続（`src/lib/firestore.ts`）
- 新規登録時の既定タグ（仕事・学習・生活）投入
- Firestore Security Rules のデプロイ
- AccountSettings のメール変更・パスワード変更（再認証フローが必要なため）

## アーキテクチャ

既存の `useTasks` / `useReports`（Context + `{data, isLoading, error}` パターン）
に倣い、`AuthProvider` を新設する。状態管理ライブラリの追加は技術スタック上
不許可のため、他の実装方式は検討していない。

```
src/
  lib/
    firebase.ts              // initializeApp + getAuth のみ export
  hooks/
    useAuth.ts                // AuthProvider / useAuth()
  features/
    auth/
      lib/
        authErrors.ts         // Firebaseエラーコード → 日本語メッセージ
        authErrors.test.ts
  components/
    PrivateRoute.tsx
```

### `src/lib/firebase.ts`

`import.meta.env.VITE_FIREBASE_*` から `firebaseConfig` を組み立て、
`initializeApp` と `getAuth` の結果のみを export する。Firestore
（`getFirestore`）はステップ9で追加する。

### `src/hooks/useAuth.ts`

```ts
type AuthContextValue = {
  user: User | null       // firebase/auth の User 型をそのまま利用
  isLoading: boolean       // 初回 onAuthStateChanged 解決までは true
  error: string | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
}
```

- `useEffect` 内で `onAuthStateChanged(auth, ...)` を購読し、`user` と
  `isLoading` を更新する。
- 各アクション（`signIn` 等）は Firebase SDK 呼び出しを `await` し、失敗時は
  そのまま `throw` する（呼び出し元のフォームで `catch` して表示する）。
- 独自の `User` 型は `src/types/index.ts` に追加しない。Firebase の `User`
  型（`email` / `displayName` / `uid` など）をそのまま使う。

### `src/features/auth/lib/authErrors.ts`

`unknown` を受け取り、`FirebaseError` かどうかを型ガードで判定して
`code` を日本語メッセージに変換する（`any` は使用しない）。マッピング対象：
`auth/invalid-credential` `auth/wrong-password` `auth/user-not-found`
`auth/email-already-in-use` `auth/weak-password` `auth/too-many-requests`
`auth/popup-closed-by-user` `auth/network-request-failed`、その他は汎用メッセージ。

### `src/components/PrivateRoute.tsx`

- `useAuth()` の `isLoading` が true の間は中央寄せの `<Skeleton />` を表示。
- `user` が null なら `<Navigate to="/login" replace />`。
- 認証済みなら `<Outlet />` を描画。

### `src/App.tsx`

`AuthProvider` で全体をラップし、`AppLayout` を含む Route グループを
`PrivateRoute` で保護する。`/login` `/signup` `/reset-password` は
保護対象外のまま。

## エラー表示方針

- Firestore由来の画面全体のエラー（データ取得失敗）: 既存通り Sonner トースト
  + 再試行ボタン（このドキュメントの対象外）。
- ログイン/登録/パスワード再設定フォームの送信エラー: そのフォームの送信
  ボタン直上にインラインで赤文字表示（`authErrors.ts` のメッセージ）。
  トーストにしない理由は、フォーム操作と直接関係する文脈依存のエラーであり、
  画面全体への通知より入力欄の近くで見せる方が自然なため。

## 各フォームの接続内容

- **LoginForm**: `signIn(email, password)` 成功で `navigate("/")`。失敗時は
  インラインエラー。`GoogleAuthButton` の `onClick` で
  `signInWithGoogle()` を呼ぶ。
- **SignupForm**: `signUp(email, password)` 成功で `navigate("/")`。
  既定タグ投入は行わない。Google 側も同様に `signInWithGoogle()`。
- **ResetPasswordForm**: `sendPasswordReset(email)` 成功で既存の「送信済み」
  UI（`sentTo` state）に切り替え。失敗時はインラインエラー。
- **AccountSettings**: `handleLogout` を `await signOut()` の後に
  `navigate("/login")` へ変更。メール/パスワード変更フォームは変更しない
  （合意によりモックのまま）。
- **AppLayout**: `CURRENT_USER_DISPLAY_NAME` の直書きをやめ、
  `useAuth()` の `user.displayName ?? user.email ?? "ゲスト"` を使う。

## 環境変数

`.env`（gitignore対象、値は実際のFirebase設定）と `.env.example`
（コミット対象、値は空のテンプレート）を作成。`.gitignore` に `.env` /
`.env.local` を追加する。

## テスト・検証

- `authErrors.ts` は純粋関数なので vitest で単体テストを書く
  （既存の `useQuickAddParser.test.ts` と同じ形式）。
- Firebase SDK 呼び出しそのもの（`useAuth` 内部）はモック環境が未整備のため
  今回は自動テスト対象外とする。
- `npm run build`（`tsc -b && vite build`）で型チェック。
- 開発サーバー起動後、ブラウザ（Claude in Chrome）でテスト用アカウントを
  実際に1つ作成し、ログイン／ログアウト／Googleログインの一連の流れを
  手動確認する。

## 補足: リポジトリ状態について

このプロジェクトディレクトリは現時点で git リポジトリではないため
（`git status` が `not a git repository` を返す）、本来この設計ドキュメントは
git にコミットする運用だが、今回はコミットできない。ファイルとして
`docs/superpowers/specs/` 配下に保存するのみとする。
