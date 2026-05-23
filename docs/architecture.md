# システムアーキテクチャ

## 全体構成

```mermaid
graph TD
    User["ユーザー（PC / スマートフォン）"]
    FE["フロントエンド\nNext.js 15 App Router + TypeScript\nVercel（無料枠）"]

    subgraph BE["バックエンド  Go 1.22 + Gin  Fly.io（無料枠）"]
        T1["TIER 1\nOllama ローカルLLM\nコスト: $0"]
        T2["TIER 2（ユーザー選択時のみ）\nClaude Haiku 4.5 API\n+ プロンプトキャッシング\nコスト: ~$0.01/月"]
    end

    DB["Supabase\nPostgreSQL（DB）+ Auth（認証）\n無料枠（500MB）"]

    User -->|HTTPS| FE
    FE -->|"REST API (JSON)"| BE
    BE --> DB
```

## 技術選定の理由

| 技術            | 選定理由                                                      |
| --------------- | ------------------------------------------------------------- |
| Next.js 15      | App Routerでシンプルなルーティング、TypeScript統一            |
| Go + Gin        | goroutineでAI処理の並列化、タイムアウト制限なし、軽量バイナリ |
| Ollama          | AI処理コストをほぼゼロに（月$0.01程度）                       |
| Supabase        | PostgreSQL + 認証が無料枠で揃う                               |
| Vercel + Fly.io | 無料枠で本番運用可能                                          |

## ディレクトリ構成

```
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
│   ├── architecture.md                 # 本ファイル
│   ├── database.md
│   ├── api.md
│   ├── screens.md
│   ├── ai-flow.md
│   └── security.md
│
├── CLAUDE.md
├── REQUIREMENTS.md
└── .gitignore
```
