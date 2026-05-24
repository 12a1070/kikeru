# タスク3: DBマイグレーション実行

**フェーズ:** 1 - 環境構築  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 2時間

---

## 作業内容

- Supabase SQL エディタで `docs/database.md` のマイグレーション SQL を実行
  - `meetings` テーブル作成
  - `memos` テーブル作成
  - `meeting_results` テーブル作成
- RLS（Row Level Security）ポリシーの設定
- Supabase 上でテーブルとポリシーが正しく作成されたことを確認

## 使用技術・ライブラリ

- Supabase（PostgreSQL）
- SQL

## 成果物（ファイル名）

- `supabase/migrations/001_initial_schema.sql`（SQLファイルとしてプロジェクトに保存）
