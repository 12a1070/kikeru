# KIKERU（キケル）

会議後の理解を深めるAIツール。

Fathomなどで取得した会議のトランスクリプトを貼り付けると、AIが疑問の解消・議事録・ネクストアクションを自動で生成します。

## できること

- 会議中に気になった単語・疑問をメモしておくと、AIがトランスクリプトの文脈をもとに解説
- 入力したメモを会議後に一覧で確認
- 決定事項・保留事項を議事録として自動整理
- 「何を・いつ・どうやって・なぜ」まで落とし込んだネクストアクションを生成
- 「もっと詳しく」で特定のメモを深掘り

## 使い方

1. 会議中：わからなかった単語・気になったことをメモする
2. 会議後：Fathomのトランスクリプトをコピーしてkikeruに貼り付ける
3. AIが疑問の解消・議事録・ネクストアクションを生成する

## 技術スタック

- Next.js 15 + TypeScript
- Supabase（PostgreSQL + Auth）
- Gemini Flash API
- Vercel

## 開発環境

```bash
npm install
npm run dev
```

環境変数は `.env.local` に設定してください。

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```
