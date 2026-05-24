# タスク18: エラーハンドリング整備

**フェーズ:** 6 - テスト・デプロイ  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 2時間

---

## 作業内容

- 全 Route Handler に統一エラーレスポンス形式を適用（`docs/api.md` の形式）
  - `UNAUTHORIZED` / `MEETING_NOT_FOUND` / `ALREADY_PROCESSING` / `AI_PROCESS_FAILED`
- Next.js の `error.tsx` でページレベルのエラーハンドリング
- AI 処理失敗時のリトライ UI（「再試行」ボタン）
- Gemini API のレートリミット / タイムアウト対応

## 使用技術・ライブラリ

- Next.js（`error.tsx`, `not-found.tsx`）

## 成果物（ファイル名）

- `app/error.tsx`
- `app/not-found.tsx`
- `lib/api-error.ts`（エラーレスポンス生成ユーティリティ）
