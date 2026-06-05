import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-4">
      <h2 className="text-lg font-semibold">ページが見つかりません</h2>
      <p className="text-sm text-muted-foreground text-center">
        お探しのページは存在しないか、削除された可能性があります。
      </p>
      <Link href="/meetings" className={buttonVariants()}>
        会議一覧へ戻る
      </Link>
    </div>
  );
}
