# AI処理フロー詳細

## シーケンス図

```mermaid
sequenceDiagram
    participant FE as フロントエンド
    participant RH as Route Handlers (Next.js)
    participant AI as Claude Haiku API

    FE->>RH: POST /api/v1/meetings
    RH->>RH: DB保存(pending)
    RH-->>FE: 201 Created

    FE->>RH: POST /api/v1/meetings/:id/process
    RH->>RH: status→processing
    RH-->>FE: 200 (processing)
    RH->>AI: プロンプト送信

    FE->>RH: GET /api/v1/meetings/:id/results
    RH-->>FE: status: processing
    Note over FE: 3秒後再試行

    AI-->>RH: JSON結果
    RH->>RH: DB保存(done)

    FE->>RH: GET /api/v1/meetings/:id/results
    RH-->>FE: status: done + 結果
    Note over FE: 結果を表示
```

## プロンプト設計

**システムプロンプト（Claude Haiku APIに毎回送る固定部分）:**
```
あなたは会議の理解を支援するAIアシスタントです。
トランスクリプトとメモを分析し、以下をJSON形式のみで出力してください。
説明文・コードブロック記号は不要です。
出力スキーマ:
{
  "question_answers": [{"memo": "", "type": "word|flow", "context": "", "explanation": ""}],
  "summary": {"decided": [], "pending": []},
  "next_actions": {"my_tasks": [{"id": "", "task": "", "deadline": "", "completed": false}], "confirm_tasks": [{"id": "", "task": "", "completed": false}]}
}
```

**ユーザープロンプト（毎回変わる部分）:**
```
【トランスクリプト】
{transcript}
【メモ（わからなかったこと）】
{memos}
```

## TIER構成

| TIER | 使用AI | 発火条件 | コスト |
| ---- | ------ | -------- | ------ |
| TIER 1 | Claude Haiku 4.5 API | 会議処理時、常に実行 | ~$0.50/月 |
| TIER 2 | Claude Haiku 4.5 API | ユーザーが「もっと詳しく」を押した時のみ | 追加コストわずか |

TIER 2は該当メモ + トランスクリプトの前後50行のみ送信してコストを最小化する。
