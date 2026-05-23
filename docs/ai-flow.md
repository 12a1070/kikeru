# AI処理フロー詳細

## シーケンス図

```mermaid
sequenceDiagram
    participant FE as フロントエンド
    participant BE as バックエンド(Go)
    participant AI as Ollama

    FE->>BE: POST /meetings
    BE->>BE: DB保存(pending)
    BE-->>FE: 201 Created

    FE->>BE: POST /process
    BE->>BE: status→processing
    BE-->>FE: 200 (processing)
    BE->>AI: プロンプト送信

    FE->>BE: GET /results
    BE-->>FE: status: processing
    Note over FE: 3秒後再試行

    AI-->>BE: JSON結果
    BE->>BE: DB保存(done)

    FE->>BE: GET /results
    BE-->>FE: status: done + 結果
    Note over FE: 結果を表示
```

## プロンプト設計

**システムプロンプト（Ollamaに毎回送る固定部分）:**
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
| TIER 1 | Ollama（ローカルLLM） | 会議処理時、常に実行 | $0 |
| TIER 2 | Claude Haiku 4.5 API | ユーザーが「もっと詳しく」を押した時のみ | ~$0.01/月 |

TIER 2は該当メモ + トランスクリプトの前後50行のみ送信してコストを最小化する。
