# タスク10: Gemini Flash APIクライアント実装

**フェーズ:** 4 - AI処理機能  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 3時間

---

## 作業内容

- `@google/generative-ai` パッケージをインストール
- Gemini Flash API クライアントの初期化と共通設定を実装
- `docs/ai-flow.md` のシステムプロンプトを定数として定義
- API キーを環境変数（`GEMINI_API_KEY`）から取得
- 疎通確認（簡単なプロンプトでレスポンスを確認）

## 使用技術・ライブラリ

- `@google/generative-ai`
- Gemini 1.5 Flash（無料枠）

## 成果物（ファイル名）

- `lib/gemini.ts`
- `.env.example`（`GEMINI_API_KEY` 追記）
