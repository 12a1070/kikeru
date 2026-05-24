# タスク8: 会議詳細取得API

**フェーズ:** 3 - 会議管理API  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 2時間

---

## 作業内容

- `GET /api/v1/meetings/:id` の Route Handler を実装
  - 会議情報 + メモ一覧を返す
  - 他ユーザーの会議へのアクセスは 404 を返す（RLS で保護）
  - レスポンス: `{ id, title, transcript, status, memos[], created_at }`

## 使用技術・ライブラリ

- Next.js Route Handlers
- Supabase

## 成果物（ファイル名）

- `app/api/v1/meetings/[id]/route.ts`（GET部分）
