# システムアーキテクチャ

## 全体構成

```mermaid
graph TD
    User["ユーザー（PC / スマートフォン）"]

    subgraph FE["Next.js 14 App Router + TypeScript  Vercel（無料枠）"]
        T1["TIER 1: Claude Haiku 4.5 API（メイン）"]
        T2["TIER 2: Claude Haiku 4.5 API（詳細化時）"]
    end

    DB["Supabase\nPostgreSQL（DB）+ Auth（認証）\n無料枠（500MB）"]
    Claude["Anthropic\nClaude Haiku 4.5 API"]

    User -->|HTTPS| FE
    FE --> DB
    FE --> Claude
```

## 技術選定の理由

| 技術                    | 選定理由                                                   |
| ----------------------- | ---------------------------------------------------------- |
| Next.js 14              | App Routerでシンプルなルーティング、TypeScript統一         |
| Next.js Route Handlers  | AI処理をサーバーサイドで実行、インフラ1箇所で管理         |
| Claude Haiku 4.5 API    | AI処理（月$0.50程度）、プロンプトキャッシング対応          |
| Supabase                | PostgreSQL + 認証が無料枠で揃う                            |
| Vercel                  | 無料枠で本番運用可能                                       |

## ディレクトリ構成

```
kikeru/
├── app/
│   ├── (auth)/login/page.tsx
│   ├── dashboard/page.tsx              # 会議一覧
│   ├── meetings/
│   │   ├── new/page.tsx               # 新規会議
│   │   └── [id]/page.tsx              # 会議結果
│   ├── api/v1/
│   │   ├── meetings/route.ts
│   │   └── meetings/[id]/
│   │       ├── process/route.ts
│   │       ├── results/route.ts
│   │       └── next-actions/[task_id]/route.ts
│   └── layout.tsx
├── components/
│   ├── ui/                            # shadcn/ui
│   └── features/
│       ├── meeting/
│       │   ├── MeetingCard.tsx
│       │   ├── TranscriptInput.tsx
│       │   └── MemoInput.tsx
│       └── result/
│           ├── QuestionAnswer.tsx
│           ├── Summary.tsx
│           └── NextActions.tsx
├── lib/
│   ├── supabase.ts
│   └── claude.ts                      # Claude Haiku API クライアント
├── docs/
│   ├── architecture.md                # 本ファイル
│   ├── database.md
│   ├── api.md
│   ├── screens.md
│   ├── ai-flow.md
│   └── security.md
├── CLAUDE.md
├── REQUIREMENTS.md
└── .gitignore
```
