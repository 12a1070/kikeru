# セキュリティ・エラーハンドリング・環境変数

## 認証フロー

1. Supabase Auth でGoogle / メールログイン
2. JWT トークン発行（有効期限: 1時間）
3. フロントがトークンをメモリ管理（localStorageは使わない）
4. APIリクエスト時に `Authorization: Bearer {token}` を付与
5. GoバックエンドがSupabase公開鍵でJWT検証
6. DBのRLSにより本人データのみアクセス可

## データ保護

| 対象             | 対策                                             |
| ---------------- | ------------------------------------------------ |
| トランスクリプト | SupabaseのDB暗号化 + RLSで本人のみアクセス       |
| JWTトークン      | HTTPS通信のみ、有効期限1時間                     |
| Claude APIキー   | バックエンドの環境変数管理、フロントに露出しない |

## エラーハンドリング

### AI処理失敗

```
Ollamaが失敗
→ 自動リトライ（1回）
→ 失敗 → status: error をDBに保存
→ フロントに「処理に失敗しました。再試行できます」を表示
```

### ポーリングのタイムアウト

AI処理開始後、3秒ごとに `GET /results` をポーリング。
3分（180秒）経過しても `done` にならない場合はエラー表示。

## 環境変数

### フロントエンド（`.env.local`）

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_API_URL=
```

### バックエンド（`.env`）

```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
CLAUDE_API_KEY=
OLLAMA_HOST=http://localhost:11434
PORT=8080
```
