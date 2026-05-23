# KIKERU（キケル）設計書

**バージョン:** 1.0
**作成日:** 2026-05-22
**対象:** Phase 1 (MVP)
**ステータス:** Draft（メンターレビュー待ち）

---

## 1. システムアーキテクチャ

### 全体構成
┌─────────────────────────────────────────────────────────┐
│ ユーザー（PC / スマートフォン）                         │
└─────────────────────┬───────────────────────────────────┘
│ HTTPS
┌─────────────────────▼───────────────────────────────────┐
│ フロントエンド                                          │
│ Next.js 14 (App Router) + TypeScript                    │
│ Vercel（無料枠）                                        │
└─────────────────────┬───────────────────────────────────┘
│ REST API (JSON)
┌─────────────────────▼───────────────────────────────────┐
│ バックエンド                                            │
│ Go 1.22 + Gin                                           │
│ Fly.io（無料枠）                                        │
│                                                         │
│  ┌──────────────┐   ┌───────────────────────────────┐  │
│  │ TIER 1       │   │ TIER 2（ユーザー選択時のみ）  │  │
│  │ Ollama       │   │ Claude Haiku 4.5 API          │  │
│  │ ローカルLLM  │   │ + プロンプトキャッシング      │  │
│  │ コスト: $0   │   │ コスト: ~$0.01/月             │  │
│  └──────────────┘   └───────────────────────────────┘  │
└─────────────────────┬───────────────────────────────────┘
│
┌─────────────────────▼───────────────────────────────────┐
│ Supabase                                                │
│ PostgreSQL（DB）+ Auth（認証）                          │
│ 無料枠（500MB）                                         │
└─────────────────────────────────────────────────────────┘

### 技術選定の理由

| 技術            | 選定理由                                                      |
| --------------- | ------------------------------------------------------------- |
| Next.js 14      | App Routerでシンプルなルーティング、TypeScript統一            |
| Go + Gin        | goroutineでAI処理の並列化、タイムアウト制限なし、軽量バイナリ |
| Ollama          | AI処理コストをほぼゼロに（月$0.01程度）                       |
| Supabase        | PostgreSQL + 認証が無料枠で揃う                               |
| Vercel + Fly.io | 無料枠で本番運用可能                                          |

---

## 2. データベース設計

### ER図
users
└──< meetings
└──< memos
└──  meeting_results

### テーブル定義

#### users（Supabase Authが自動管理）

| カラム     | 型        | 説明                        |
| ---------- | --------- | --------------------------- |
| id         | UUID      | PK（Supabase Auth自動生成） |
| email      | VARCHAR   | メールアドレス              |
| created_at | TIMESTAMP | 作成日時                    |

#### meetings（会議セッション）

| カラム     | 型           | NULL     | 説明                                        |
| ---------- | ------------ | -------- | ------------------------------------------- |
| id         | UUID         | NOT NULL | PK（gen_random_uuid()）                     |
| user_id    | UUID         | NOT NULL | FK → users.id                               |
| title      | VARCHAR(255) | NULL     | 会議タイトル（未入力なら日付を自動設定）    |
| transcript | TEXT         | NOT NULL | Fathom等から貼り付けたトランスクリプト      |
| status     | VARCHAR(20)  | NOT NULL | `pending` / `processing` / `done` / `error` |
| created_at | TIMESTAMP    | NOT NULL | 作成日時                                    |
| updated_at | TIMESTAMP    | NOT NULL | 更新日時                                    |

#### memos（会議中のメモ）

| カラム     | 型        | NULL     | 説明             |
| ---------- | --------- | -------- | ---------------- |
| id         | UUID      | NOT NULL | PK               |
| meeting_id | UUID      | NOT NULL | FK → meetings.id |
| content    | TEXT      | NOT NULL | メモの内容       |
| created_at | TIMESTAMP | NOT NULL | 作成日時         |

#### meeting_results（AI処理結果）

| カラム           | 型          | NULL     | 説明                         |
| ---------------- | ----------- | -------- | ---------------------------- |
| id               | UUID        | NOT NULL | PK                           |
| meeting_id       | UUID        | NOT NULL | FK → meetings.id（UNIQUE）   |
| question_answers | JSONB       | NULL     | 疑問解消リスト               |
| summary          | JSONB       | NULL     | 議事録（決定事項・保留事項） |
| next_actions     | JSONB       | NULL     | ネクストアクション           |
| processed_by     | VARCHAR(20) | NOT NULL | `ollama` / `claude`          |
| created_at       | TIMESTAMP   | NOT NULL | 作成日時                     |

### JSONBスキーマ定義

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

### マイグレーションSQL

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

---

## 3. API設計

### 認証

全APIエンドポイントに `Authorization: Bearer <supabase_jwt_token>` が必要。

### エンドポイント一覧

| メソッド | パス                           | 説明                                          |
| -------- | ------------------------------ | --------------------------------------------- |
| POST     | `/api/v1/meetings`             | 会議作成（トランスクリプト + メモを同時送信） |
| GET      | `/api/v1/meetings`             | 会議一覧取得                                  |
| GET      | `/api/v1/meetings/:id`         | 会議詳細取得                                  |
| DELETE   | `/api/v1/meetings/:id`         | 会議削除                                      |
| POST     | `/api/v1/meetings/:id/process` | AI処理実行（TIER 1: Ollama）                  |
| POST     | `/api/v1/meetings/:id/enhance` | AI詳細化（TIER 2: Claude、任意）              |
| GET      | `/api/v1/meetings/:id/results` | AI処理結果取得                                |
| PATCH    | `/api/v1/meetings/:meeting_id/next-actions/:task_id` | ネクストアクションの完了状態更新 |

### リクエスト / レスポンス定義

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
// ※ 処理完了はポーリングで確認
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

### エラーレスポンス共通形式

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

---

## 4. 画面設計

### 画面遷移
[ログイン画面]
│ ログイン成功
▼
[会議一覧画面] ──[+ 新しい会議]──▶ [新規会議画面]
│                                    │ 処理開始
│ 会議を選択                         ▼
└──────────────────────────────▶ [会議結果画面]

### 各画面ワイヤーフレーム

**ログイン画面**
┌─────────────────────────────────────┐
│                                     │
│           KIKERU（キケル）           │
│      会議後の理解を深めるツール      │
│                                     │
│  ┌───────────────────────────────┐  │
│  │     Googleでログイン          │  │
│  └───────────────────────────────┘  │
│             または                  │
│  ┌───────────────────────────────┐  │
│  │  メールアドレス               │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │  パスワード                   │  │
│  └───────────────────────────────┘  │
│  ┌───────────────────────────────┐  │
│  │         ログイン              │  │
│  └───────────────────────────────┘  │
└─────────────────────────────────────┘

**会議一覧画面**
┌─────────────────────────────────────────────┐
│ KIKERU                        [+ 新しい会議] │
├─────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────┐ │
│ │ 2026-05-22  メンタリング                │ │
│ │ 疑問: 3件  ネクストアクション: 5件      │ │
│ └─────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────┐ │
│ │ 2026-05-15  定例1on1                    │ │
│ │ 疑問: 1件  ネクストアクション: 3件      │ │
│ └─────────────────────────────────────────┘ │
└─────────────────────────────────────────────┘

**新規会議画面**
┌─────────────────────────────────────────────┐
│ ← 戻る  新しい会議                          │
├─────────────────────────────────────────────┤
│ タイトル（任意）                            │
│ ┌─────────────────────────────────────────┐ │
│ │ 例: 2026-05-22 メンタリング             │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│ トランスクリプト ※必須                     │
│ ┌─────────────────────────────────────────┐ │
│ │                                         │ │
│ │  Fathomからコピーしたテキストを          │ │
│ │  貼り付けてください                     │ │
│ │                                         │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│ 会議中のメモ（任意）                        │
│ ┌─────────────────────────────────────────┐ │
│ │ スケーラビリティ              [×]       │ │
│ │ 話の流れがわからなかった      [×]       │ │
│ └─────────────────────────────────────────┘ │
│ [+ メモを追加]                              │
│                                             │
│    ┌─────────────────────────────────────┐  │
│    │         AIで処理する →             │  │
│    └─────────────────────────────────────┘  │
└─────────────────────────────────────────────┘

**会議結果画面**
┌─────────────────────────────────────────────┐
│ ← 戻る  2026-05-22 メンタリング             │
├─────────────────────────────────────────────┤
│ 疑問の解消                                  │
│                                             │
│ 📌 スケーラビリティ                         │
│ 利用者が増えても対応できる拡張性のこと。    │
│ 「このシステムはスケーラビリティが...」     │
│                        [💡 もっと詳しく]   │
│ ─────────────────────────────────────────── │
│ 📌 話の流れがわからなかった                 │
│ 前半はAPI改善、後半はインフラの話でした。   │
│                        [💡 もっと詳しく]   │
│                                             │
├─────────────────────────────────────────────┤
│ 議事録                                      │
│ ✅ 決定  APIのレスポンス改善を優先する      │
│ ⏳ 保留  マイクロサービス化の検討           │
│                                             │
├─────────────────────────────────────────────┤
│ ネクストアクション                          │
│                                             │
│ 自分がやること                              │
│ ☐  APIの改善案を作成（〜5/29）             │
│ ☐  テストケースを追加                      │
│                                             │
│ 相手に確認すること                          │
│ ☐  次回1on1の日程確認                      │
└─────────────────────────────────────────────┘

---

## 5. AI処理フロー詳細

### シーケンス図
フロントエンド        バックエンド(Go)       Ollama
│                    │                   │
│─POST /meetings────▶│                   │
│                    │ DB保存(pending)    │
│◀─201 Created───────│                   │
│                    │                   │
│─POST /process─────▶│                   │
│                    │ status→processing  │
│◀─200(processing)───│                   │
│                    │─プロンプト送信────▶│
│                    │                   │ AI処理中
│─GET /results──────▶│                   │
│◀─status:processing─│                   │
│  （3秒後再試行）    │                   │
│                    │◀─JSON結果─────────│
│                    │ DB保存(done)       │
│─GET /results──────▶│                   │
│◀─status:done+結果──│                   │
│ 結果を表示          │                   │

### プロンプト設計

システムプロンプト（Ollamaに毎回送る固定部分）:
あなたは会議の理解を支援するAIアシスタントです。
トランスクリプトとメモを分析し、以下をJSON形式のみで出力してください。
説明文・コードブロック記号は不要です。
出力スキーマ:
{
"question_answers": [{"memo": "", "type": "word|flow", "context": "", "explanation": ""}],
"summary": {"decided": [], "pending": []},
"next_actions": {"my_tasks": [{"id": "", "task": "", "deadline": "", "completed": false}], "confirm_tasks": [{"id": "", "task": "", "completed": false}]}
}

ユーザープロンプト（毎回変わる部分）:
【トランスクリプト】
{transcript}
【メモ（わからなかったこと）】
{memos}

### TIER 2 Claude詳細化の条件

ユーザーが「💡 もっと詳しく」を押した時のみ発火。
該当メモ + トランスクリプトの前後50行のみ送信（コスト最小化）。

---

## 6. ディレクトリ構成
kikeru/
├── frontend/
│   ├── app/
│   │   ├── (auth)/login/page.tsx
│   │   ├── dashboard/page.tsx          # 会議一覧
│   │   ├── meetings/
│   │   │   ├── new/page.tsx            # 新規会議
│   │   │   └── [id]/page.tsx           # 会議結果
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                         # shadcn/ui
│   │   └── features/
│   │       ├── meeting/
│   │       │   ├── MeetingCard.tsx
│   │       │   ├── TranscriptInput.tsx
│   │       │   └── MemoInput.tsx
│   │       └── result/
│   │           ├── QuestionAnswer.tsx
│   │           ├── Summary.tsx
│   │           └── NextActions.tsx
│   └── lib/
│       ├── api.ts                      # バックエンドAPI呼び出し
│       └── supabase.ts
│
├── backend/
│   ├── cmd/server/main.go
│   ├── internal/
│   │   ├── handler/
│   │   │   ├── meeting.go
│   │   │   └── result.go
│   │   ├── service/
│   │   │   ├── meeting_service.go
│   │   │   └── ai_service.go
│   │   ├── repository/
│   │   │   └── meeting_repo.go
│   │   └── model/
│   │       └── meeting.go
│   └── pkg/ai/
│       ├── ollama.go                   # TIER 1
│       └── claude.go                   # TIER 2
│
├── docs/
│   ├── DESIGN.md                       # 本ファイル
│   └── ai-context/                     # 非公開（.gitignore）
│
├── REQUIREMENTS.md
└── .gitignore

---

## 7. セキュリティ設計

### 認証フロー

Supabase Auth でGoogle / メールログイン
JWT トークン発行（有効期限: 1時間）
フロントがトークンをメモリ管理（localStorageは使わない）
APIリクエスト時に Authorization: Bearer {token} を付与
GoバックエンドがSupabase公開鍵でJWT検証
DBのRLSにより本人データのみアクセス可


### データ保護

| 対象             | 対策                                             |
| ---------------- | ------------------------------------------------ |
| トランスクリプト | SupabaseのDB暗号化 + RLSで本人のみアクセス       |
| JWTトークン      | HTTPS通信のみ、有効期限1時間                     |
| Claude APIキー   | バックエンドの環境変数管理、フロントに露出しない |

---

## 8. エラーハンドリング

### AI処理失敗
Ollamaが失敗
→ 自動リトライ（1回）
→ 失敗 → status: error をDBに保存
→ フロントに「処理に失敗しました。再試行できます」を表示

### ポーリングのタイムアウト
AI処理開始後、3秒ごとに GET /results をポーリング
3分（180秒）経過しても done にならない場合はエラー表示

---

## 9. 環境変数

### フロントエンド（`.env.local`）

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_API_URL=
```

### バックエンド（`.env`）

```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
CLAUDE_API_KEY=
OLLAMA_HOST=http://localhost:11434
PORT=8080
```
