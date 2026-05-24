# タスク12: AI処理ロジック実装

**フェーズ:** 4 - AI処理機能  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 4時間

---

## 作業内容

- トランスクリプト + メモから Gemini Flash API へのプロンプトを組み立てる関数を実装
- Gemini のレスポンス（JSON文字列）をパースして `meeting_results` スキーマに変換
- `next_actions` の各タスクに UUID を付与
- AI 処理成功時: `meeting_results` テーブルにインサート、`meetings.status` を `done` に更新
- AI 処理失敗時: `meetings.status` を `error` に更新
- TIER 2（詳細化）用の関数も実装（該当メモ + 前後50行のみ送信）

## 使用技術・ライブラリ

- `@google/generative-ai`
- `uuid`（タスクID生成）

## 成果物（ファイル名）

- `lib/ai-processor.ts`（TIER 1処理関数）
- `lib/ai-enhancer.ts`（TIER 2処理関数）
