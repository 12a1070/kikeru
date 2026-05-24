# タスク7: 会議一覧取得API

**フェーズ:** 3 - 会議管理API  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 2時間

---

## 作業内容

- `GET /api/v1/meetings` の Route Handler を実装
  - ログインユーザーの会議一覧を `created_at` 降順で取得
  - 各会議の疑問件数・ネクストアクション件数も集計して返す
  - レスポンス: `{ meetings: [{ id, title, status, created_at, question_count, action_count }] }`

## 使用技術・ライブラリ

- Next.js Route Handlers
- Supabase（PostgreSQL JOIN / COUNT）

## 成果物（ファイル名）

- `app/api/v1/meetings/route.ts`（GET部分 ※タスク6と同ファイル）
