# 日録 バックエンド（FastAPI + MySQL）

テーブルの設計は `docs/日録_ER図.drawio` が正です。

## Docker で起動する（ふだんはこれ）

コマンドはすべて backend フォルダで実行します。MySQL と API がまとめて起動します。

```sh
docker compose up -d --build --wait   # 起動（初回と requirements.txt を変えたときは --build が必要）
docker compose logs -f api            # API のログを見る（再設定メールのリンクもここに出る）
docker compose exec api pytest        # コンテナの中でテストを流す
docker compose stop                   # 止める（データは残る）
docker compose down -v                # コンテナとデータを消す
```

- API は `http://127.0.0.1:8000`、一覧は `http://127.0.0.1:8000/docs` です。
- 起動するたびにマイグレーションを最新まで当ててから API が立ち上がります。
- `app/`・`migrations/`・`tests/` はコンテナと共有しているので、保存すると API が自動で再起動します。
- 8000 番がほかで使われているときは、`API_PORT=8010 docker compose up -d` のようにポートを変え、画面側も `API_PROXY_TARGET=http://127.0.0.1:8010 npm run dev` で合わせます。
- MySQL は `127.0.0.1:3307` です（3306 は手元の別の MySQL と重なりやすいため）。接続先は `mysql+pymysql://nichiroku:nichiroku_local@127.0.0.1:3307/nichiroku?charset=utf8mb4`（ローカル専用の値）。
- サーバーの照合順序は `utf8mb4_0900_as_ci`、タイムゾーンは UTC にしてあります。
- backend/.env がなくても起動します。Google ログインやメール送信を使うとき、値を変えたいときは backend/.env に書きます（下の表）。`SECRET_KEY` は既定でローカル専用の値が入ります。

## Docker を使わずに API を動かす

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

設定は環境変数か backend/.env から読みます。

| 名前 | 内容 |
|---|---|
| `DATABASE_URL` | DB の接続先（上の Docker の値） |
| `SECRET_KEY` | ログイン状態のトークンに署名する鍵。32文字以上。`openssl rand -hex 32` で作る |
| `APP_URL` | 画面の URL。再設定メールのリンクに使う。既定は `http://localhost:5173` |
| `COOKIE_SECURE` | http で動かすときだけ `false`。既定は `true` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google ログインの OAuth クライアント（Google Cloud で「ウェブ アプリケーション」として発行し、承認済みの JavaScript 生成元に画面の URL を足す）。なければ Google ログインだけ使えない |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `MAIL_FROM` | メール送信（Gmail なら `smtp.gmail.com`・587・アプリパスワード）。`SMTP_HOST` がなければメールは送らず、API のログに本文（再設定リンク）を出す |

画面側（リポジトリ直下の .env）には、Google ログイン用に `VITE_GOOGLE_CLIENT_ID`（上と同じ ID）を書きます。
画面の開発サーバー（`npm run dev`）は `/api` を `http://127.0.0.1:8000` へ転送します。8000 番がほかで使われているときは、API を別のポートで起動し、`API_PROXY_TARGET=http://127.0.0.1:<ポート> npm run dev` で転送先を合わせます。

```sh
cat > .env <<EOF
DATABASE_URL=mysql+pymysql://nichiroku:nichiroku_local@127.0.0.1:3307/nichiroku?charset=utf8mb4
SECRET_KEY=$(openssl rand -hex 32)
EOF
```

### 起動とテスト

```sh
.venv/bin/uvicorn app.main:app --reload   # http://127.0.0.1:8000/docs で API の一覧を見られる
.venv/bin/pytest                          # Docker の MySQL を使う。テストのデータは最後に取り消される
```

## ファイルの置き方

役割ごとのフォルダに分け、その中を機能ごとのファイルにしています。新しい機能（タスクなど）は、各フォルダに同じ名前のファイルを足します。

```
app/
  main.py          アプリの起動とルーターの登録だけ
  core/            アプリ全体で使う土台（設定・DB 接続・パスワードとトークン・Cookie・メール）
  models/          テーブルに対応するモデル。1テーブル1ファイル（列はマイグレーションに合わせる）
  schemas/         API で受け取る値・返す値の形（JSON は camelCase）
  services/        判定と DB の読み書き（HTTP のことは知らない）
  routers/         API の入り口（HTTP のことだけ）
  dependencies.py  ルーターで使う共通部品（ログイン中の利用者など）
tests/             API ごとのテスト
```

## マイグレーション

```sh
.venv/bin/alembic upgrade head        # 最新まで適用
.venv/bin/alembic downgrade -1        # 1つ戻す
.venv/bin/alembic upgrade head --sql  # 実行せずに SQL だけ表示
```

## アプリ側で守ること

- DB への接続ごとに `SET time_zone = '+00:00'` を実行する（日時は UTC で保存する決まり。Docker の MySQL は既定で UTC だが、本番の設定に頼らないため）。
- マイグレーションの冒頭に書いた「DB では守れないルール」（計測中は1件まで、サブタスクの入れ子は1段まで など）。
- 新規登録のときに、組み込みの見出し3つ（done・tomorrow・note）と通知3種類の行を作る。
