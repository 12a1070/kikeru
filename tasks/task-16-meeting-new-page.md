# タスク16: 新規会議作成画面

**フェーズ:** 5 - 画面実装  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 4時間

---

## 作業内容

- 新規会議作成画面の実装（`docs/screens.md` のワイヤーフレーム参照）
  - タイトル入力フィールド（任意）
  - トランスクリプト貼り付けエリア（必須・大きめのテキストエリア）
  - メモ入力フィールド（タグ形式で複数追加・削除可能）
  - 「AIで処理する」ボタン
- フォーム送信処理
  - `POST /api/v1/meetings` でデータ保存
  - `POST /api/v1/meetings/:id/process` でAI処理開始
  - 会議結果画面（`/meetings/:id`）へ遷移

## 使用技術・ライブラリ

- Next.js App Router（Client Components）
- shadcn/ui（Textarea, Input, Button, Badge）
- React State

## 成果物（ファイル名）

- `app/meetings/new/page.tsx`
- `components/features/meeting/TranscriptInput.tsx`
- `components/features/meeting/MemoInput.tsx`
