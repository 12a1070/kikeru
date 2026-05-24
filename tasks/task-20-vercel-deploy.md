# タスク20: Vercel本番デプロイ

**フェーズ:** 6 - テスト・デプロイ  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 1時間

---

## 作業内容

- Vercel に本番環境の環境変数を設定
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `GEMINI_API_KEY`
- Supabase の本番 URL を Vercel の Allowed Origins に追加
- デプロイして全機能の動作確認（ゴールデンパスの E2E 手動テスト）
  - ログイン → 新規会議作成 → AI処理 → 結果確認 → チェック更新

## 使用技術・ライブラリ

- Vercel CLI または Vercel ダッシュボード

## 成果物（ファイル名）

- `.env.example`（最終版）
