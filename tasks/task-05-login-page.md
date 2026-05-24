# タスク5: ログイン画面実装

**フェーズ:** 2 - 認証機能  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 3時間

---

## 作業内容

- ログイン画面 UI の実装（`docs/screens.md` のワイヤーフレーム参照）
  - Google OAuth ログインボタン
  - メール / パスワードフォーム
- フォームバリデーション（未入力チェック）
- ログイン成功後に `/dashboard` へリダイレクト
- エラーメッセージの表示（認証失敗時）

## 使用技術・ライブラリ

- Next.js App Router（`app/(auth)/login/page.tsx`）
- shadcn/ui（Button, Input, Card）
- Supabase Auth

## 成果物（ファイル名）

- `app/(auth)/login/page.tsx`
- `app/(auth)/layout.tsx`
