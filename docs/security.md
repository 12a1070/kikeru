# セキュリティ・エラーハンドリング・環境変数

## 認証フロー

1. Supabase Auth でGoogle / メールログイン
2. JWT トークン発行（有効期限: 1時間）
3. フロントがトークンをメモリ管理（localStorageは使わない）
4. APIリクエスト時に `Authorization: Bearer {token}` を付与
5. Next.js Route HandlersがSupabase公開鍵でJWT検証
6. DBのRLSにより本人データのみアクセス可

## データ保護

| 対象             | 対策                                             |
| ---------------- | ------------------------------------------------ |
| トランスクリプト | SupabaseのDB暗号化 + RLSで本人のみアクセス       |
| JWTトークン      | HTTPS通信のみ、有効期限1時間                     |
| Gemini APIキー   | サーバーサイド（Route Handlers）のみで使用、フロントに露出しない |

## エラーハンドリング

### AI処理失敗

```
Gemini Flash APIが失敗
→ 自動リトライ（1回）
→ 失敗 → status: error をDBに保存
→ フロントに「処理に失敗しました。再試行できます」を表示
```

### ポーリングのタイムアウト

AI処理開始後、3秒ごとに `GET /results` をポーリング。
3分（180秒）経過しても `done` にならない場合はエラー表示。

## 環境変数

### Next.js（`.env.local`）

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

Gemini API キーの取得方法: https://ai.google.dev/gemini-api/docs/api-key
