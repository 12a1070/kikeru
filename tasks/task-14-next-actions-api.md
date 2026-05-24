# タスク14: ネクストアクション更新API

**フェーズ:** 4 - AI処理機能  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 3時間

---

## 作業内容

- `PATCH /api/v1/meetings/:meeting_id/next-actions/:task_id` の Route Handler を実装
  - `meeting_results.next_actions` の JSONB 内の該当タスクの `completed` を更新
  - リクエスト: `{ completed: boolean }`
  - レスポンス: `{ meeting_id, task_id, completed }`
- JSONB 内の特定要素の更新（`jsonb_set` を使った SQL の実装）

## 使用技術・ライブラリ

- Next.js Route Handlers
- Supabase（PostgreSQL `jsonb_set`）

## 成果物（ファイル名）

- `app/api/v1/meetings/[id]/next-actions/[task_id]/route.ts`
