# タスク6: 会議作成API

**フェーズ:** 3 - 会議管理API  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 3時間

---

## 作業内容

- `POST /api/v1/meetings` の Route Handler を実装
  - リクエストボディ: `{ title?, transcript, memos[] }`
  - `title` 省略時は日時（`YYYY-MM-DD HH:mm`）を自動設定
  - `meetings` テーブルと `memos` テーブルへの同時インサート（トランザクション）
  - レスポンス: `{ id, title, status: "pending", created_at }`
- JWT からユーザーIDを取得して `user_id` に設定
- 入力バリデーション（`transcript` 必須チェック）

## 使用技術・ライブラリ

- Next.js Route Handlers
- Supabase（`@supabase/ssr`）

## 成果物（ファイル名）

- `app/api/v1/meetings/route.ts`（POST部分）
