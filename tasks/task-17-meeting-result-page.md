# タスク17: 会議結果表示画面

**フェーズ:** 5 - 画面実装  
**ステータス:** `[ ]` 未着手  
**所要時間目安:** 4時間

---

## 作業内容

- 会議結果画面の実装（`docs/screens.md` のワイヤーフレーム参照）
  - AI処理中のローディング表示（3秒ごとにポーリング）
  - 疑問解消セクション（メモ・コンテキスト・解説を表示、「もっと詳しく」ボタン付き）
  - 議事録セクション（決定事項・保留事項をラベルで区別）
  - ネクストアクションセクション（チェックリスト形式、チェックでDB更新）
  - 「もっと詳しく」クリックで TIER 2 詳細化を実行

## 使用技術・ライブラリ

- Next.js App Router（Client Components）
- shadcn/ui（Checkbox, Badge, Separator, Skeleton）
- `setInterval` / `clearInterval`（ポーリング）

## 成果物（ファイル名）

- `app/meetings/[id]/page.tsx`
- `components/features/result/QuestionAnswer.tsx`
- `components/features/result/Summary.tsx`
- `components/features/result/NextActions.tsx`
