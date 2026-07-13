"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, RefreshCw, Trash2 } from "lucide-react";
import { RoadmapSection } from "@/components/features/roadmap/RoadmapSection";

type AnalysisAxis = {
  label: string;
  content: string;
};

type Analysis = {
  what: AnalysisAxis;
  whom: AnalysisAxis;
  result: AnalysisAxis;
  why: AnalysisAxis;
  how: AnalysisAxis;
};

type EpisodeResult = {
  episode_id: string;
  status: "pending" | "processing" | "done" | "error";
  analysis: Analysis | null;
};

type EpisodeInfo = {
  id: string;
  title: string;
};

const AXIS_ICONS: Record<string, string> = {
  what: "📋",
  whom: "👥",
  result: "📊",
  why: "🔍",
  how: "💡",
};

function AxisContent({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) {
    return <p className="text-sm text-muted-foreground">{text}</p>;
  }
  return (
    <ul className="flex flex-col gap-1">
      {lines.map((line, i) => (
        <li key={i} className="text-sm text-muted-foreground">
          · {line.replace(/^[・•\-]\s*/, "")}
        </li>
      ))}
    </ul>
  );
}

export default function EpisodeResultPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [result, setResult] = useState<EpisodeResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [episodeInfo, setEpisodeInfo] = useState<EpisodeInfo | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const fetchResult = useCallback(async () => {
    const res = await fetch(`/api/v1/episodes/${id}/results`);
    if (res.status === 404) { setNotFound(true); return null; }
    if (!res.ok) return null;
    const data: EpisodeResult = await res.json();
    setResult(data);
    return data;
  }, [id]);

  useEffect(() => {
    fetch(`/api/v1/episodes/${id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.id) setEpisodeInfo({ id: data.id, title: data.title });
      });
  }, [id]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      const data = await fetchResult();
      if (data?.status === "pending" || data?.status === "processing") {
        timer = setTimeout(poll, 3000);
      }
    }

    poll();
    return () => clearTimeout(timer);
  }, [fetchResult, retryKey]);

  async function handleRetry() {
    setResult(null);
    await fetch(`/api/v1/episodes/${id}/process`, { method: "POST" });
    setRetryKey((k) => k + 1);
  }

  async function handleDelete() {
    if (!confirm("このエピソードを削除しますか？")) return;
    setDeleting(true);
    const res = await fetch(`/api/v1/episodes/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/episodes");
    } else {
      setDeleting(false);
    }
  }

  const isProcessing =
    !notFound && (!result || result.status === "pending" || result.status === "processing");

  const axisOrder = ["what", "whom", "result", "why", "how"] as const;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={() => router.push("/episodes")}>
            <ChevronLeft className="size-4" />
            戻る
          </Button>
          <h1 className="font-bold truncate">{episodeInfo?.title ?? "エピソード"}</h1>
        </div>
        <div className="flex items-center gap-2">
          {result?.status === "done" && (
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCw className="size-4 mr-1" />
              再分析
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleDelete}
            disabled={deleting}
          >
            <Trash2 className="size-4 mr-1" />
            削除
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-6">
        {notFound && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-muted-foreground text-sm">エピソードが見つかりません</p>
            <Button variant="outline" onClick={() => router.push("/episodes")}>
              一覧へ戻る
            </Button>
          </div>
        )}

        {isProcessing && (
          <div className="flex flex-col gap-4">
            <div className="text-center py-8 flex flex-col items-center gap-2">
              <div className="text-muted-foreground">AIが分析中です...</div>
              <div className="text-xs text-muted-foreground">しばらくお待ちください</div>
            </div>
            {[...Array(3)].map((_, i) => (
              <div key={i} className="rounded-lg border p-4 flex flex-col gap-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            ))}
          </div>
        )}

        {result?.status === "error" && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-destructive text-sm text-center">
              AI分析に失敗しました。もう一度お試しください。
            </p>
            <Button variant="outline" onClick={handleRetry}>
              <RefreshCw className="size-4 mr-1" />
              再試行
            </Button>
          </div>
        )}

        {result?.status === "done" && result.analysis && (
          <>
            {axisOrder.map((key) => {
              const axis = result.analysis![key];
              return (
                <Card key={key}>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {AXIS_ICONS[key]} {axis.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <AxisContent text={axis.content} />
                  </CardContent>
                </Card>
              );
            })}
            <div className="border-t pt-6">
              <RoadmapSection episodeId={id} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
