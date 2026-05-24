# タスク4: 認証API・ミドルウェア実装

**フェーズ:** 2 - 認証機能  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 2時間

---

## 作業内容

- Supabase Auth を使ったログイン・ログアウト Route Handler を実装
  - `POST /api/v1/auth/login`（メール / パスワード）
  - `POST /api/v1/auth/logout`
  - `GET /api/v1/auth/callback`（Google OAuth コールバック）
- Next.js Middleware で未認証ユーザーをログイン画面にリダイレクト
- JWT トークンを Cookie に保存するセッション管理

## 使用技術・ライブラリ

- Supabase Auth（`@supabase/ssr`）
- Next.js Middleware

## 成果物（ファイル名）

- `app/api/v1/auth/login/route.ts`
- `app/api/v1/auth/logout/route.ts`
- `app/api/v1/auth/callback/route.ts`
- `middleware.ts`
