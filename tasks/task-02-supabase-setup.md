# タスク2: Supabase接続セットアップ

**フェーズ:** 1 - 環境構築  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 2時間

---

## 作業内容

- Supabase プロジェクト作成
- `@supabase/supabase-js` と `@supabase/ssr` をインストール
- サーバーサイド・クライアントサイド両用の Supabase クライアントを実装
- 環境変数（`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`）を設定
- 接続確認（簡単なクエリで疎通テスト）

## 使用技術・ライブラリ

- `@supabase/supabase-js`
- `@supabase/ssr`

## 成果物（ファイル名）

- `lib/supabase.ts`（サーバー・クライアント両用エクスポート）
