# タスク9: 会議削除API

**フェーズ:** 3 - 会議管理API  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 3時間

---

## 作業内容

- `DELETE /api/v1/meetings/:id` の Route Handler を実装
  - カスケード削除（`memos`・`meeting_results` も同時削除）
  - 削除成功: 204 No Content
  - 存在しない / 他ユーザーの会議: 404
- 削除確認ダイアログ用のフロントエンドコンポーネントも作成

## 使用技術・ライブラリ

- Next.js Route Handlers
- Supabase
- shadcn/ui（AlertDialog）

## 成果物（ファイル名）

- `app/api/v1/meetings/[id]/route.ts`（DELETE部分 ※タスク8と同ファイル）
- `components/features/meeting/DeleteMeetingDialog.tsx`
