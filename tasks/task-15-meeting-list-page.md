# タスク15: 会議一覧画面

**フェーズ:** 5 - 画面実装  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 4時間

---

## 作業内容

- ダッシュボード（会議一覧）画面の実装（`docs/screens.md` のワイヤーフレーム参照）
  - 会議カードコンポーネント（タイトル・日付・疑問件数・アクション件数）
  - 「+ 新しい会議」ボタン（`/meetings/new` へ遷移）
  - 会議カードクリックで `/meetings/:id` へ遷移
  - 削除ボタン（確認ダイアログ付き）
- 会議が0件の場合の空状態表示
- サーバーコンポーネントでデータフェッチ

## 使用技術・ライブラリ

- Next.js App Router（Server Components）
- shadcn/ui（Card, Button）

## 成果物（ファイル名）

- `app/dashboard/page.tsx`
- `components/features/meeting/MeetingCard.tsx`
