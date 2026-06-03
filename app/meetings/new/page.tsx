"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, Plus, X } from "lucide-react";

export default function NewMeetingPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [transcript, setTranscript] = useState("");
  const [memos, setMemos] = useState<string[]>([""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function addMemo() {
    setMemos((prev) => [...prev, ""]);
  }

  function removeMemo(idx: number) {
    setMemos((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateMemo(idx: number, value: string) {
    setMemos((prev) => prev.map((m, i) => (i === idx ? value : m)));
  }

  async function handleSubmit() {
    setError("");
    if (!transcript.trim()) {
      setError("トランスクリプトを入力してください");
      return;
    }

    setLoading(true);
    try {
      const validMemos = memos.filter((m) => m.trim() !== "");

      const createRes = await fetch("/api/v1/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, transcript, memos: validMemos }),
      });

      if (!createRes.ok) {
        const data = await createRes.json();
        setError(data.error?.message ?? "会議の作成に失敗しました");
        return;
      }

      const meeting = await createRes.json();

      await fetch(`/api/v1/meetings/${meeting.id}/process`, {
        method: "POST",
      });

      router.push(`/meetings/${meeting.id}`);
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
        <h1 className="font-bold">新しい会議</h1>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">タイトル（任意）</label>
          <Input
            placeholder="例: 2026-05-22 メンタリング"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">
            トランスクリプト <span className="text-destructive">※必須</span>
          </label>
          <Textarea
            placeholder="Fathomからコピーしたテキストを貼り付けてください"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            className="min-h-48"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">会議中のメモ（任意）</label>
          {memos.map((memo, idx) => (
            <div key={idx} className="flex gap-2">
              <Input
                placeholder="わからなかった単語・気になったこと"
                value={memo}
                onChange={(e) => updateMemo(idx, e.target.value)}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeMemo(idx)}
                className="shrink-0"
              >
                <X className="size-4" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addMemo} className="w-fit">
            <Plus className="size-4" />
            メモを追加
          </Button>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button onClick={handleSubmit} disabled={loading} className="w-full" size="lg">
          {loading ? "処理中..." : "AIで処理する →"}
        </Button>
      </main>
    </div>
  );
}
