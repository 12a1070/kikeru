# KIKERU 開発タスク一覧

**目標期間:** 3週間（約55時間）  
**更新日:** 2026-05-24  
**ステータス凡例:** `[ ]` 未着手 / `[→]` 進行中 / `[x]` 完了

---

## フェーズ1: 環境構築（計6時間）

---

### タスク1: Next.jsプロジェクトセットアップ

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- `create-next-app` で Next.js 15 + TypeScript プロジェクトを初期化
- shadcn/ui をインストール・初期化（`npx shadcn@latest init`）
- ESLint / Prettier の設定
- `.env.local` のサンプルファイル（`.env.example`）作成
- Vercel プロジェクトと GitHub リポジトリを連携

**使用技術・ライブラリ:**
- Next.js 15 (App Router)
- TypeScript
- shadcn/ui
- Tailwind CSS（shadcn/ui に同梱）

**成果物（ファイル名）:**
- `app/layout.tsx`
- `app/page.tsx`
- `components/ui/` （shadcn/ui 初期コンポーネント）
- `.env.example`
- `tailwind.config.ts`

---

### タスク2: Supabase接続セットアップ

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- Supabase プロジェクト作成
- `@supabase/supabase-js` と `@supabase/ssr` をインストール
- サーバーサイド・クライアントサイド両用の Supabase クライアントを実装
- 環境変数（`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`）を設定
- 接続確認（簡単なクエリで疎通テスト）

**使用技術・ライブラリ:**
- `@supabase/supabase-js`
- `@supabase/ssr`

**成果物（ファイル名）:**
- `lib/supabase.ts`（サーバー・クライアント両用エクスポート）

---

### タスク3: DBマイグレーション実行

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- Supabase SQL エディタで `docs/database.md` のマイグレーション SQL を実行
  - `meetings` テーブル作成
  - `memos` テーブル作成
  - `meeting_results` テーブル作成
- RLS（Row Level Security）ポリシーの設定
- Supabase 上でテーブルとポリシーが正しく作成されたことを確認
- `processed_by` フィールドのデフォルト値を `gemini` に修正（設計書の Gemini Flash API 対応）

**使用技術・ライブラリ:**
- Supabase（PostgreSQL）
- SQL

**成果物（ファイル名）:**
- `supabase/migrations/001_initial_schema.sql`（SQLファイルとしてプロジェクトに保存）

---

## フェーズ2: 認証機能（計5時間）

---

### タスク4: 認証API・ミドルウェア実装

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- Supabase Auth を使ったログイン・ログアウト Route Handler を実装
  - `POST /api/v1/auth/login`（メール / パスワード）
  - `POST /api/v1/auth/logout`
  - `GET /api/v1/auth/callback`（Google OAuth コールバック）
- Next.js Middleware で未認証ユーザーをログイン画面にリダイレクト
- JWT トークンを Cookie に保存するセッション管理

**使用技術・ライブラリ:**
- Supabase Auth（`@supabase/ssr`）
- Next.js Middleware

**成果物（ファイル名）:**
- `app/api/v1/auth/login/route.ts`
- `app/api/v1/auth/logout/route.ts`
- `app/api/v1/auth/callback/route.ts`
- `middleware.ts`

---

### タスク5: ログイン画面実装

**ステータス:** `[ ]`  
**所要時間目安:** 3時間

**作業内容:**
- ログイン画面 UI の実装（`docs/screens.md` のワイヤーフレーム参照）
  - Google OAuth ログインボタン
  - メール / パスワードフォーム
- フォームバリデーション（未入力チェック）
- ログイン成功後に `/dashboard` へリダイレクト
- エラーメッセージの表示（認証失敗時）

**使用技術・ライブラリ:**
- Next.js App Router（`app/(auth)/login/page.tsx`）
- shadcn/ui（Button, Input, Card）
- Supabase Auth

**成果物（ファイル名）:**
- `app/(auth)/login/page.tsx`
- `app/(auth)/layout.tsx`

---

## フェーズ3: 会議管理API（計10時間）

---

### タスク6: 会議作成API

**ステータス:** `[ ]`  
**所要時間目安:** 3時間

**作業内容:**
- `POST /api/v1/meetings` の Route Handler を実装
  - リクエストボディ: `{ title?, transcript, memos[] }`
  - `title` 省略時は日時（`YYYY-MM-DD HH:mm`）を自動設定
  - `meetings` テーブルと `memos` テーブルへの同時インサート（トランザクション）
  - レスポンス: `{ id, title, status: "pending", created_at }`
- JWT からユーザーIDを取得して `user_id` に設定
- 入力バリデーション（`transcript` 必須チェック）

**使用技術・ライブラリ:**
- Next.js Route Handlers
- Supabase（`@supabase/ssr`）

**成果物（ファイル名）:**
- `app/api/v1/meetings/route.ts`（POST部分）

---

### タスク7: 会議一覧取得API

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- `GET /api/v1/meetings` の Route Handler を実装
  - ログインユーザーの会議一覧を `created_at` 降順で取得
  - 各会議の疑問件数・ネクストアクション件数も集計して返す
  - レスポンス: `{ meetings: [{ id, title, status, created_at, question_count, action_count }] }`

**使用技術・ライブラリ:**
- Next.js Route Handlers
- Supabase（PostgreSQL JOIN / COUNT）

**成果物（ファイル名）:**
- `app/api/v1/meetings/route.ts`（GET部分 ※タスク6と同ファイル）

---

### タスク8: 会議詳細取得API

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- `GET /api/v1/meetings/:id` の Route Handler を実装
  - 会議情報 + メモ一覧を返す
  - 他ユーザーの会議へのアクセスは 404 を返す（RLS で保護）
  - レスポンス: `{ id, title, transcript, status, memos[], created_at }`

**使用技術・ライブラリ:**
- Next.js Route Handlers
- Supabase

**成果物（ファイル名）:**
- `app/api/v1/meetings/[id]/route.ts`（GET部分）

---

### タスク9: 会議削除API

**ステータス:** `[ ]`  
**所要時間目安:** 3時間

**作業内容:**
- `DELETE /api/v1/meetings/:id` の Route Handler を実装
  - カスケード削除（`memos`・`meeting_results` も同時削除）
  - 削除成功: 204 No Content
  - 存在しない / 他ユーザーの会議: 404
- 削除確認ダイアログ用のフロントエンドコンポーネントも作成

**使用技術・ライブラリ:**
- Next.js Route Handlers
- Supabase
- shadcn/ui（AlertDialog）

**成果物（ファイル名）:**
- `app/api/v1/meetings/[id]/route.ts`（DELETE部分 ※タスク8と同ファイル）
- `components/features/meeting/DeleteMeetingDialog.tsx`

---

## フェーズ4: AI処理機能（計17時間）

---

### タスク10: Gemini Flash API クライアント実装

**ステータス:** `[ ]`  
**所要時間目安:** 3時間

**作業内容:**
- `@google/generative-ai` パッケージをインストール
- Gemini Flash API クライアントの初期化と共通設定を実装
- `docs/ai-flow.md` のシステムプロンプトを定数として定義
- API キーを環境変数（`GEMINI_API_KEY`）から取得
- 疎通確認（簡単なプロンプトでレスポンスを確認）

**使用技術・ライブラリ:**
- `@google/generative-ai`
- Gemini 1.5 Flash（無料枠）

**成果物（ファイル名）:**
- `lib/gemini.ts`
- `.env.example`（`GEMINI_API_KEY` 追記）

---

### タスク11: AI処理開始API

**ステータス:** `[ ]`  
**所要時間目安:** 3時間

**作業内容:**
- `POST /api/v1/meetings/:id/process` の Route Handler を実装
  - `meetings.status` を `processing` に更新
  - 非同期で AI 処理を開始（処理完了を待たずに 200 を返す）
  - 既に `processing` 中なら 409 ALREADY_PROCESSING を返す
  - レスポンス: `{ status: "processing" }`
- Next.js の非同期処理（`waitUntil` または edge runtime）の検討・実装

**使用技術・ライブラリ:**
- Next.js Route Handlers
- Supabase
- Vercel Functions（非同期処理）

**成果物（ファイル名）:**
- `app/api/v1/meetings/[id]/process/route.ts`

---

### タスク12: AI処理ロジック実装

**ステータス:** `[ ]`  
**所要時間目安:** 4時間

**作業内容:**
- トランスクリプト + メモから Gemini Flash API へのプロンプトを組み立てる関数を実装
- Gemini のレスポンス（JSON文字列）をパースして `meeting_results` スキーマに変換
- `next_actions` の各タスクに UUID を付与
- AI 処理成功時: `meeting_results` テーブルにインサート、`meetings.status` を `done` に更新
- AI 処理失敗時: `meetings.status` を `error` に更新
- TIER 2（詳細化）用の関数も実装（該当メモ + 前後50行のみ送信）

**使用技術・ライブラリ:**
- `@google/generative-ai`
- `uuid`（タスクID生成）

**成果物（ファイル名）:**
- `lib/ai-processor.ts`（TIER 1処理関数）
- `lib/ai-enhancer.ts`（TIER 2処理関数）

---

### タスク13: AI処理結果取得API

**ステータス:** `[ ]`  
**所要時間目安:** 4時間

**作業内容:**
- `GET /api/v1/meetings/:id/results` の Route Handler を実装
  - `meetings.status` が `pending` / `processing` なら `{ status }` のみ返す
  - `done` になったら `meeting_results` の全データを返す
  - レスポンス: `{ meeting_id, status, processed_by, question_answers, summary, next_actions }`
- `POST /api/v1/meetings/:id/enhance` の Route Handler を実装（TIER 2）
  - 特定メモの詳細化処理を実行し結果を返す

**使用技術・ライブラリ:**
- Next.js Route Handlers
- Supabase

**成果物（ファイル名）:**
- `app/api/v1/meetings/[id]/results/route.ts`
- `app/api/v1/meetings/[id]/enhance/route.ts`

---

### タスク14: ネクストアクション更新API

**ステータス:** `[ ]`  
**所要時間目安:** 3時間

**作業内容:**
- `PATCH /api/v1/meetings/:meeting_id/next-actions/:task_id` の Route Handler を実装
  - `meeting_results.next_actions` の JSONB 内の該当タスクの `completed` を更新
  - リクエスト: `{ completed: boolean }`
  - レスポンス: `{ meeting_id, task_id, completed }`
- JSONB 内の特定要素の更新（`jsonb_set` を使った SQL の実装）

**使用技術・ライブラリ:**
- Next.js Route Handlers
- Supabase（PostgreSQL `jsonb_set`）

**成果物（ファイル名）:**
- `app/api/v1/meetings/[id]/next-actions/[task_id]/route.ts`

---

## フェーズ5: 画面実装（計12時間）

---

### タスク15: 会議一覧画面

**ステータス:** `[ ]`  
**所要時間目安:** 4時間

**作業内容:**
- ダッシュボード（会議一覧）画面の実装（`docs/screens.md` のワイヤーフレーム参照）
  - 会議カードコンポーネント（タイトル・日付・疑問件数・アクション件数）
  - 「+ 新しい会議」ボタン（`/meetings/new` へ遷移）
  - 会議カードクリックで `/meetings/:id` へ遷移
  - 削除ボタン（確認ダイアログ付き）
- 会議が0件の場合の空状態表示
- サーバーコンポーネントでデータフェッチ

**使用技術・ライブラリ:**
- Next.js App Router（Server Components）
- shadcn/ui（Card, Button）

**成果物（ファイル名）:**
- `app/dashboard/page.tsx`
- `components/features/meeting/MeetingCard.tsx`

---

### タスク16: 新規会議作成画面

**ステータス:** `[ ]`  
**所要時間目安:** 4時間

**作業内容:**
- 新規会議作成画面の実装（`docs/screens.md` のワイヤーフレーム参照）
  - タイトル入力フィールド（任意）
  - トランスクリプト貼り付けエリア（必須・大きめのテキストエリア）
  - メモ入力フィールド（タグ形式で複数追加・削除可能）
  - 「AIで処理する」ボタン
- フォーム送信処理
  - `POST /api/v1/meetings` でデータ保存
  - `POST /api/v1/meetings/:id/process` でAI処理開始
  - 会議結果画面（`/meetings/:id`）へ遷移

**使用技術・ライブラリ:**
- Next.js App Router（Client Components）
- shadcn/ui（Textarea, Input, Button, Badge）
- React State

**成果物（ファイル名）:**
- `app/meetings/new/page.tsx`
- `components/features/meeting/TranscriptInput.tsx`
- `components/features/meeting/MemoInput.tsx`

---

### タスク17: 会議結果表示画面

**ステータス:** `[ ]`  
**所要時間目安:** 4時間

**作業内容:**
- 会議結果画面の実装（`docs/screens.md` のワイヤーフレーム参照）
  - AI処理中のローディング表示（3秒ごとにポーリング）
  - 疑問解消セクション（メモ・コンテキスト・解説を表示、「もっと詳しく」ボタン付き）
  - 議事録セクション（決定事項・保留事項をラベルで区別）
  - ネクストアクションセクション（チェックリスト形式、チェックでDB更新）
  - 「もっと詳しく」クリックで TIER 2 詳細化を実行

**使用技術・ライブラリ:**
- Next.js App Router（Client Components）
- shadcn/ui（Checkbox, Badge, Separator, Skeleton）
- `setInterval` / `clearInterval`（ポーリング）

**成果物（ファイル名）:**
- `app/meetings/[id]/page.tsx`
- `components/features/result/QuestionAnswer.tsx`
- `components/features/result/Summary.tsx`
- `components/features/result/NextActions.tsx`

---

## フェーズ6: テスト・デプロイ（計5時間）

---

### タスク18: エラーハンドリング整備

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- 全 Route Handler に統一エラーレスポンス形式を適用（`docs/api.md` の形式）
  - `UNAUTHORIZED` / `MEETING_NOT_FOUND` / `ALREADY_PROCESSING` / `AI_PROCESS_FAILED`
- Next.js の `error.tsx` でページレベルのエラーハンドリング
- AI 処理失敗時のリトライ UI（「再試行」ボタン）
- Gemini API のレートリミット / タイムアウト対応

**使用技術・ライブラリ:**
- Next.js（`error.tsx`, `not-found.tsx`）

**成果物（ファイル名）:**
- `app/error.tsx`
- `app/not-found.tsx`
- `lib/api-error.ts`（エラーレスポンス生成ユーティリティ）

---

### タスク19: レスポンシブ対応・UIブラッシュアップ

**ステータス:** `[ ]`  
**所要時間目安:** 2時間

**作業内容:**
- PC・スマートフォン両対応のレイアウト確認・修正
  - ブレークポイント: スマートフォン（`< 768px`）・PC（`>= 768px`）
  - テキストエリアの高さ調整（スマホでも入力しやすい）
  - 会議カードのタップターゲットサイズ確認
- ローディング状態の Skeleton アニメーション
- 空状態・エラー状態の適切な表示

**使用技術・ライブラリ:**
- Tailwind CSS（レスポンシブプレフィックス `md:`, `sm:`）
- shadcn/ui（Skeleton）

**成果物（ファイル名）:**
- 各画面コンポーネントの修正（新規ファイルなし）

---

### タスク20: Vercel本番デプロイ

**ステータス:** `[ ]`  
**所要時間目安:** 1時間

**作業内容:**
- Vercel に本番環境の環境変数を設定
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `GEMINI_API_KEY`
- Supabase の本番 URL を Vercel の Allowed Origins に追加
- デプロイして全機能の動作確認（ゴールデンパスの E2E 手動テスト）
  - ログイン → 新規会議作成 → AI処理 → 結果確認 → チェック更新

**使用技術・ライブラリ:**
- Vercel CLI または Vercel ダッシュボード

**成果物（ファイル名）:**
- `.env.example`（最終版）

---

## 所要時間サマリー

| フェーズ | タスク数 | 合計時間 |
|----------|----------|----------|
| フェーズ1: 環境構築 | 3 | 6時間 |
| フェーズ2: 認証機能 | 2 | 5時間 |
| フェーズ3: 会議管理API | 4 | 10時間 |
| フェーズ4: AI処理機能 | 5 | 17時間 |
| フェーズ5: 画面実装 | 3 | 12時間 |
| フェーズ6: テスト・デプロイ | 3 | 5時間 |
| **合計** | **20** | **55時間** |

---

## 注意事項

- **依存関係:** タスクは基本的に番号順に進めること（後続タスクが前タスクの成果物に依存）
- **DBスキーマの差異:** `database.md` の `processed_by` デフォルト値は `'ollama'` だが、AI処理は Gemini Flash API に統一済み。タスク3でマイグレーション時に `'gemini'` に修正する
- **コスト上限:** Gemini Flash API の無料枠（月150万トークン）を超えないよう、実装時にトークン数を意識する
