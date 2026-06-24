"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft } from "lucide-react";

export default function NewEpisodePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit() {
    setError("");
    if (!content.trim()) {
      setError("エピソードを入力してください");
      return;
    }

    setLoading(true);
    try {
      const createRes = await fetch("/api/v1/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });

      if (!createRes.ok) {
        const data = await createRes.json();
        setError(data.error?.message ?? "エピソードの作成に失敗しました");
        return;
      }

      const episode = await createRes.json();

      await fetch(`/api/v1/episodes/${episode.id}/process`, {
        method: "POST",
      });

      router.push(`/episodes/${episode.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ChevronLeft className="size-4" />
          戻る
        </Button>
        <h1 className="font-bold">エピソード振り返り</h1>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-5">
        <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3">
          失敗・困った出来事・コミュニケーションのズレを自由に書いてください。
          AIがASD/ADHD視点で何がまずかったか・なぜそうなったか・次回どうするかを整理します。
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">タイトル（任意）</label>
          <Input
            placeholder="例: メンタリングで的外れなことを言ってしまった"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">
            エピソード <span className="text-destructive">※必須</span>
          </label>
          <Textarea
            placeholder={`例:\nメンタリングでメンターが「コードのDRYを意識して」と言った。自分はDRYを知らなかったのでとりあえず「はい」と答えたが、後で調べたら「Don't Repeat Yourself」という原則だとわかった。会議中にわからないとは言えなかった。`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-48"
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button onClick={handleSubmit} disabled={loading} className="w-full" size="lg">
          {loading ? "処理中..." : "AIで分析する →"}
        </Button>
      </main>
    </div>
  );
}
