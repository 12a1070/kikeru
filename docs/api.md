# API設計

## 認証

全APIエンドポイントに `Authorization: Bearer <supabase_jwt_token>` が必要。

## エンドポイント一覧

| メソッド | パス                                                         | 説明                                          |
| -------- | ------------------------------------------------------------ | --------------------------------------------- |
| POST     | `/api/v1/meetings`                                           | 会議作成（トランスクリプト + メモを同時送信） |
| GET      | `/api/v1/meetings`                                           | 会議一覧取得                                  |
| GET      | `/api/v1/meetings/:id`                                       | 会議詳細取得                                  |
| DELETE   | `/api/v1/meetings/:id`                                       | 会議削除                                      |
| POST     | `/api/v1/meetings/:id/process`                               | AI処理実行（TIER 1: Ollama）                  |
| POST     | `/api/v1/meetings/:id/enhance`                               | AI詳細化（TIER 2: Claude、任意）              |
| GET      | `/api/v1/meetings/:id/results`                               | AI処理結果取得                                |
| PATCH    | `/api/v1/meetings/:meeting_id/next-actions/:task_id`         | ネクストアクションの完了状態更新              |

## リクエスト / レスポンス定義

**POST /api/v1/meetings**
```json
// Request
{
  "title": "2026-05-22 メンタリング",
  "transcript": "【トランスクリプト全文】",
  "memos": ["スケーラビリティ", "話の流れがわからなかった"]
}
// ※ title は省略可（省略時は日時を自動設定）

// Response 201
{
  "id": "uuid",
  "title": "2026-05-22 メンタリング",
  "status": "pending",
  "created_at": "2026-05-22T10:00:00Z"
}
```

**POST /api/v1/meetings/:id/process**
```json
// Request: なし（本文空）

// Response 200（処理受付）
{
  "status": "processing"
}
// ※ 処理完了はポーリングで確認（3秒ごとに GET /results）
```

**GET /api/v1/meetings/:id/results**
```json
// Response 200
{
  "meeting_id": "uuid",
  "status": "done",
  "processed_by": "ollama",
  "question_answers": [...],
  "summary": {...},
  "next_actions": {...}
}
```

**PATCH /api/v1/meetings/:meeting_id/next-actions/:task_id**
```json
// Request
{
  "completed": true
}

// Response 200
{
  "meeting_id": "uuid",
  "task_id": "uuid",
  "completed": true
}
```

## API実装

Next.js Route Handlers で実装（`app/api/v1/` 配下）

**例: app/api/v1/meetings/route.ts**
```typescript
export async function POST(request: Request) {
  const { title, transcript, memos } = await request.json();
  // 処理
}
```

## エラーレスポンス共通形式

```json
{
  "error": {
    "code": "MEETING_NOT_FOUND",
    "message": "会議が見つかりません"
  }
}
```

| コード               | HTTPステータス | 説明               |
| -------------------- | -------------- | ------------------ |
| `UNAUTHORIZED`       | 401            | 認証エラー         |
| `MEETING_NOT_FOUND`  | 404            | 会議が存在しない   |
| `ALREADY_PROCESSING` | 409            | AI処理が既に実行中 |
| `AI_PROCESS_FAILED`  | 500            | AI処理失敗         |
