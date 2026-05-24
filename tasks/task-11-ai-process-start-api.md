# タスク11: AI処理開始API

**フェーズ:** 4 - AI処理機能  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 3時間

---

## 作業内容

- `POST /api/v1/meetings/:id/process` の Route Handler を実装
  - `meetings.status` を `processing` に更新
  - 非同期で AI 処理を開始（処理完了を待たずに 200 を返す）
  - 既に `processing` 中なら 409 ALREADY_PROCESSING を返す
  - レスポンス: `{ status: "processing" }`
- Next.js の非同期処理（`waitUntil` または edge runtime）の検討・実装

## 使用技術・ライブラリ

- Next.js Route Handlers
- Supabase
- Vercel Functions（非同期処理）

## 成果物（ファイル名）

- `app/api/v1/meetings/[id]/process/route.ts`
