# システムアーキテクチャ

## 全体構成

```mermaid
graph TD
    User["ユーザー（PC / スマートフォン）"]

    subgraph FE["Next.js 15 App Router  Vercel（無料枠）"]
        A["フロントエンド\n+ Route Handlers（API）\n+ Gemini Flash API 連携"]
    end

    DB["Supabase\nPostgreSQL（DB）+ Auth（認証）\n無料枠（500MB）"]

    User -->|HTTPS| FE
    FE --> DB
```

## 技術選定の理由

| 技術             | 選定理由                                                   |
| ---------------- | ---------------------------------------------------------- |
| Next.js 15       | フロント+API統合、インフラ1箇所でシンプル                  |
| Gemini Flash API | AI処理（月150万トークン無料、Phase 1は完全無料）           |
| Supabase         | PostgreSQL + 認証が無料枠で揃う                            |
| Vercel           | 無料枠で本番運用可能                                       |

### コスト試算（Phase 1）

| 項目 | サービス | 料金 |
| ---- | -------- | ---- |
| フロント+API | Vercel | $0/月 |
| データベース | Supabase | $0/月 |
| AI処理 | Gemini Flash（無料枠） | $0/月 |
| **合計** | | **$0/月** |

**利用量試算:**
- 月8回の会議（週2回×4週）
- 1会議あたり: 入力10,000トークン + 出力2,000トークン
- 月間合計: 約96,000トークン
- Gemini無料枠: 150万トークン/月
- **使用率: 約6%（無料枠内で完結）**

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
│   └── gemini.ts                      # Gemini API クライアント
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
