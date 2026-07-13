# データベース設計（ロードマップ機能）

Phase 12で追加する「会話ロードマップ機能」のテーブル設計。
既存の`episodes`（Phase 11）に対して1件のロードマップ生成結果を紐づける構成とする。

## ER図

```mermaid
erDiagram
    users ||--o{ episodes : "has"
    episodes ||--o| episode_results : "has"
    episodes ||--o{ roadmaps : "has"
    roadmaps ||--o| roadmap_results : "has"
    roadmaps ||--o{ response_feedback : "has"
    users ||--o| user_profiles : "has"
    users ||--o{ response_feedback : "has"
```

## テーブル定義

### roadmaps（ロードマップ生成セッション）

| カラム     | 型          | NULL     | 説明                                        |
| ---------- | ----------- | -------- | ------------------------------------------- |
| id         | UUID        | NOT NULL | PK（gen_random_uuid()）                     |
| user_id    | UUID        | NOT NULL | FK → users.id                               |
| episode_id | UUID        | NOT NULL | FK → episodes.id                            |
| status     | VARCHAR(20) | NOT NULL | `pending` / `processing` / `done` / `error` |
| created_at | TIMESTAMP   | NOT NULL | 作成日時                                    |
| updated_at | TIMESTAMP   | NOT NULL | 更新日時                                    |

1つのエピソードに対して複数回ロードマップを生成できるよう、`episode_id`はUNIQUE制約を付けない
（再生成のたびに新しい`roadmaps`行を作る）。

### roadmap_results（AI生成結果）

| カラム                | 型          | NULL     | 説明                                         |
| --------------------- | ----------- | -------- | -------------------------------------------- |
| id                    | UUID        | NOT NULL | PK                                           |
| roadmap_id            | UUID        | NOT NULL | FK → roadmaps.id（UNIQUE）                   |
| triggering_question   | TEXT        | NULL     | 回答例のもとになった、相手の発言・質問       |
| my_actual_response    | TEXT        | NULL     | その発言・質問に対して、実際にユーザーが返した発言 |
| intent_analysis       | TEXT        | NULL     | 相手の意図分析                               |
| intent_evidence       | TEXT        | NULL     | 意図分析の根拠（エピソードのどの部分から読み取ったか） |
| future_check          | TEXT        | NULL     | 今後、同じような場面での具体的な確認方法     |
| pattern_a             | JSONB       | NULL     | 一般的な最適解の回答候補（DBカラム名は`pattern_a`のまま維持） |
| pattern_c             | JSONB       | NULL     | 設定を反映した回答例の回答候補（DBカラム名は`pattern_c`のまま維持） |
| score                 | INTEGER     | NULL     | 実際の発言と各回答例との差分スコア（0〜100） |
| score_diff_points     | JSONB       | NULL     | スコアの差分ポイント（気づきの元になる箇条書き） |
| selected_response_id  | VARCHAR(20) | NULL     | ユーザーが選んだ回答候補のid（未選択はNULL） |
| summary               | TEXT        | NULL     | この場面全体の要点まとめ（気づき・次にどうすべきか） |
| processed_by          | VARCHAR(20) | NOT NULL | `gemini`                                     |
| created_at            | TIMESTAMP   | NOT NULL | 作成日時                                     |

`triggering_question`は008マイグレーション（`008_add_roadmap_triggering_question.sql`）で追加した列。
「回答例が何の質問に対するものか画面から分からない」というフィードバックを受けて追加した
（詳細は`docs/roadmap-prompts.md`の改訂履歴を参照）。

`my_actual_response`は010マイグレーション（`010_add_roadmap_actual_response.sql`）で追加した列。
「実際に何と答えたか」と回答例を直接対比したいという要望を受けて追加した
（詳細は`docs/roadmap-prompts.md`の改訂履歴を参照）。

`intent_evidence`・`future_check`・`summary`は011マイグレーション
（`011_add_roadmap_deep_dive_and_summary.sql`）で追加した列。メンターから「一般的な回答例を見たときに、
具体的にどの5W1Hから意図が汲み取れていないと気づいたのか、今後どう確認するつもりなのかを深掘りしたくなる」
というフィードバックを受けて追加した（詳細は`docs/roadmap-prompts.md`の改訂履歴を参照）。

### response_feedback（回答候補への手応えフィードバック）

| カラム         | 型          | NULL     | 説明                                                |
| -------------- | ----------- | -------- | --------------------------------------------------- |
| id             | UUID        | NOT NULL | PK                                                   |
| user_id        | UUID        | NOT NULL | FK → users.id                                        |
| roadmap_id     | UUID        | NOT NULL | FK → roadmaps.id                                     |
| response_id    | VARCHAR(20) | NOT NULL | フィードバック対象の回答候補id（`pattern_c`内のid）  |
| response_text  | TEXT        | NOT NULL | フィードバック対象の回答本文（生成時点のテキストを保存） |
| reaction       | VARCHAR(20) | NOT NULL | `can_say`（言えそう） / `hard`（難しい）             |
| note           | TEXT        | NULL     | 任意の一言メモ（なぜそう感じたか）                   |
| created_at     | TIMESTAMP   | NOT NULL | 作成日時                                             |

009マイグレーション（`009_add_response_feedback.sql`）で追加。「設定を反映した回答例」の生成が
一方通行で、ユーザー自身の実感（この回答例は自分には言えそう/難しい）を反映する手段がないという
フィードバックを受けて追加した。`reaction = 'hard'`のフィードバックは、次回以降のロードマップ生成
プロンプトに「過去に難しいと感じた回答の傾向」として渡され、同じ理由で実行しづらい回答例が
繰り返し提示されることを防ぐ（詳細は`docs/roadmap-prompts.md`の改訂履歴を参照）。

## JSONBスキーマ定義

**pattern_a（一般的な最適解） / pattern_c（設定を反映した回答例）**（構造は共通。`docs/roadmap-prompts.md`の出力スキーマに対応）
```json
{
  "responses": [
    {
      "id": "a-1",
      "text": "少し考える時間をいただけますでしょうか？",
      "explanation": "・即答が難しい場合に、正直に時間が必要であることを伝えることで、的外れな回答を避けます。\n・相手に配慮しつつ、自分の状況を正確に伝えることで、スムーズなコミュニケーションを促します。"
    }
  ]
}
```
`id`はDB保存時にサーバー側で採番する（`pattern_a`は`a-1`, `a-2`...、`pattern_c`は`c-1`, `c-2`...）。
`selected_response_id`はこの`id`を参照する。

**score_diff_points**
```json
[
  "実際の発言では意図確認をせずに回答したが、A・Cはどちらも一度立ち止まって確認している",
  "実際の発言は長くなりがちだが、Cは発言量を最小限に抑えている"
]
```

## マイグレーションSQL

```sql
-- roadmaps
CREATE TABLE roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  episode_id UUID NOT NULL REFERENCES episodes(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- roadmap_results
CREATE TABLE roadmap_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL UNIQUE REFERENCES roadmaps(id) ON DELETE CASCADE,
  intent_analysis TEXT,
  pattern_a JSONB,
  pattern_c JSONB,
  score INTEGER,
  score_diff_points JSONB,
  selected_response_id VARCHAR(20),
  processed_by VARCHAR(20) NOT NULL DEFAULT 'gemini',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS（Row Level Security）: 本人のデータのみアクセス可
ALTER TABLE roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE roadmap_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "roadmaps_user_only" ON roadmaps
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "roadmap_results_user_only" ON roadmap_results
  FOR ALL USING (
    roadmap_id IN (SELECT id FROM roadmaps WHERE user_id = auth.uid())
  );
```

**追加マイグレーション（008_add_roadmap_triggering_question.sql）:**
```sql
ALTER TABLE roadmap_results
  ADD COLUMN triggering_question TEXT;
```

**追加マイグレーション（009_add_response_feedback.sql）:**
```sql
-- response_feedback
CREATE TABLE response_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  roadmap_id UUID NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
  response_id VARCHAR(20) NOT NULL,
  response_text TEXT NOT NULL,
  reaction VARCHAR(20) NOT NULL,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS
ALTER TABLE response_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "response_feedback_user_only" ON response_feedback
  FOR ALL USING (auth.uid() = user_id);
```

**追加マイグレーション（010_add_roadmap_actual_response.sql）:**
```sql
ALTER TABLE roadmap_results
  ADD COLUMN my_actual_response TEXT;
```

**追加マイグレーション（011_add_roadmap_deep_dive_and_summary.sql）:**
```sql
ALTER TABLE roadmap_results
  ADD COLUMN intent_evidence TEXT,
  ADD COLUMN future_check TEXT,
  ADD COLUMN summary TEXT;
```

## 補足: スコア算出について

スコアはGemini呼び出し1回の中では生成しない（`docs/roadmap-prompts.md`のプロンプトはintent_analysis /
pattern_a / pattern_cのみを返す）。ロードマップ生成処理（`lib/roadmap-processor.ts`）内で、
生成されたpattern_a / pattern_cと、生成ステップで抽出した`my_actual_response`（実際にユーザーが
返した発言）を用いて追加のGemini呼び出しでスコアと差分ポイントを算出し、同じ`roadmap_results`行に書き込む。
