# データベース設計

## ER図

```mermaid
erDiagram
    users ||--o{ meetings : "has"
    meetings ||--o{ memos : "has"
    meetings ||--o| meeting_results : "has"
```

## テーブル定義

### users（Supabase Authが自動管理）

| カラム     | 型        | 説明                        |
| ---------- | --------- | --------------------------- |
| id         | UUID      | PK（Supabase Auth自動生成） |
| email      | VARCHAR   | メールアドレス              |
| created_at | TIMESTAMP | 作成日時                    |

### meetings（会議セッション）

| カラム     | 型           | NULL     | 説明                                        |
| ---------- | ------------ | -------- | ------------------------------------------- |
| id         | UUID         | NOT NULL | PK（gen_random_uuid()）                     |
| user_id    | UUID         | NOT NULL | FK → users.id                               |
| title      | VARCHAR(255) | NULL     | 会議タイトル（未入力なら日付を自動設定）    |
| transcript | TEXT         | NOT NULL | Fathom等から貼り付けたトランスクリプト      |
| status     | VARCHAR(20)  | NOT NULL | `pending` / `processing` / `done` / `error` |
| created_at | TIMESTAMP    | NOT NULL | 作成日時                                    |
| updated_at | TIMESTAMP    | NOT NULL | 更新日時                                    |

### memos（会議中のメモ）

| カラム     | 型        | NULL     | 説明             |
| ---------- | --------- | -------- | ---------------- |
| id         | UUID      | NOT NULL | PK               |
| meeting_id | UUID      | NOT NULL | FK → meetings.id |
| content    | TEXT      | NOT NULL | メモの内容       |
| created_at | TIMESTAMP | NOT NULL | 作成日時         |

### meeting_results（AI処理結果）

| カラム           | 型          | NULL     | 説明                         |
| ---------------- | ----------- | -------- | ---------------------------- |
| id               | UUID        | NOT NULL | PK                           |
| meeting_id       | UUID        | NOT NULL | FK → meetings.id（UNIQUE）   |
| question_answers | JSONB       | NULL     | 疑問解消リスト               |
| summary          | JSONB       | NULL     | 議事録（決定事項・保留事項） |
| next_actions     | JSONB       | NULL     | ネクストアクション           |
| processed_by     | VARCHAR(20) | NOT NULL | `ollama` / `claude`          |
| created_at       | TIMESTAMP   | NOT NULL | 作成日時                     |

## JSONBスキーマ定義

**question_answers**
```json
[
  {
    "memo": "スケーラビリティ",
    "type": "word",
    "context": "「このシステムはスケーラビリティが課題で...」",
    "explanation": "利用者や処理量が増えても対応できる拡張性のこと。"
  }
]
```
`type` は `word`（単語の意味） / `flow`（話の流れ） のいずれか（AIが自動分類）

**summary**
```json
{
  "decided": ["APIのレスポンス改善を優先する"],
  "pending": ["マイクロサービス化の検討（Aさんが持ち帰り）"]
}
```

**next_actions**
```json
{
  "my_tasks": [
    {
      "id": "uuid",
      "task": "APIのレスポンス改善案を作成",
      "deadline": "2026-05-29",
      "completed": false
    }
  ],
  "confirm_tasks": [
    {
      "id": "uuid",
      "task": "次回1on1の日程確認",
      "completed": false
    }
  ]
}
```

## マイグレーションSQL

```sql
-- meetings
CREATE TABLE meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title VARCHAR(255),
  transcript TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- memos
CREATE TABLE memos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- meeting_results
CREATE TABLE meeting_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id UUID NOT NULL UNIQUE REFERENCES meetings(id) ON DELETE CASCADE,
  question_answers JSONB,
  summary JSONB,
  next_actions JSONB,
  processed_by VARCHAR(20) NOT NULL DEFAULT 'ollama',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS（Row Level Security）: 本人のデータのみアクセス可
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE memos ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ユーザー自身のみ" ON meetings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "会議に紐づくメモ" ON memos
  FOR ALL USING (
    meeting_id IN (SELECT id FROM meetings WHERE user_id = auth.uid())
  );

CREATE POLICY "会議に紐づく結果" ON meeting_results
  FOR ALL USING (
    meeting_id IN (SELECT id FROM meetings WHERE user_id = auth.uid())
  );
```
