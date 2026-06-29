"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft } from "lucide-react";

type SourceType = "manual" | "transcript";

export default function NewEpisodePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [situation, setSituation] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("transcript");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit() {
    setError("");
    if (!situation.trim()) {
      setError(
        sourceType === "transcript"
          ? "トランスクリプトを貼り付けてください"
          : "エピソードの内容を入力してください"
      );
      return;
    }

    setLoading(true);
    try {
      const createRes = await fetch("/api/v1/episodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, situation, source_type: sourceType }),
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
        <h1 className="font-bold">エピソードを記録</h1>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-5">
        <div className="flex gap-2">
          <Button
            variant={sourceType === "transcript" ? "default" : "outline"}
            size="sm"
            onClick={() => setSourceType("transcript")}
          >
            トランスクリプトから自動生成
          </Button>
          <Button
            variant={sourceType === "manual" ? "default" : "outline"}
            size="sm"
            onClick={() => setSourceType("manual")}
          >
            手動で入力
          </Button>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">タイトル（任意）</label>
          <Input
            placeholder="例: チームMTGでの認識のズレ"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">
            {sourceType === "transcript" ? (
              <>トランスクリプト <span className="text-destructive">※必須</span></>
            ) : (
              <>何があったか <span className="text-destructive">※必須</span></>
            )}
          </label>
          {sourceType === "transcript" && (
            <p className="text-xs text-muted-foreground">
              Fathom等の文字起こしをそのまま貼り付けてください。誤字修正・要点抽出・分析をAIが自動で行います。
            </p>
          )}
          <Textarea
            placeholder={
              sourceType === "transcript"
                ? "文字起こしをそのまま貼り付けてください"
                : "どんな場面で、何が起きて、どう感じたかを自由に書いてください"
            }
            value={situation}
            onChange={(e) => setSituation(e.target.value)}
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
