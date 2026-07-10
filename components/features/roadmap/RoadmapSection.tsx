"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardAction } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, Sparkles, RefreshCw, Settings } from "lucide-react";

type ResponseCandidate = {
  id: string;
  text: string;
  explanation: string;
};

type Pattern = {
  responses: ResponseCandidate[];
};

type RoadmapResult = {
  roadmap_id: string;
  episode_id: string;
  status: "pending" | "processing" | "done" | "error";
  triggering_question: string | null;
  intent_analysis: string | null;
  pattern_a: Pattern | null;
  pattern_c: Pattern | null;
  score: number | null;
  score_diff_points: string[] | null;
  selected_response_id: string | null;
};

function ResponseCard({
  response,
  selected,
  onSelect,
}: {
  response: ResponseCandidate;
  selected: boolean;
  onSelect: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={cn(
        "rounded-lg border p-3 flex flex-col gap-2 cursor-pointer transition-colors",
        selected ? "border-primary bg-primary/5" : "hover:bg-muted/50"
      )}
      onClick={onSelect}
    >
      <div className="flex items-start gap-2">
        <input
          type="radio"
          checked={selected}
          onChange={onSelect}
          className="mt-1"
        />
        <p className="text-sm flex-1">{response.text}</p>
      </div>
      <button
        type="button"
        className="text-xs text-muted-foreground flex items-center gap-1 self-start"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        {open ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
        解説
      </button>
      {open && (
        <p className="text-xs text-muted-foreground bg-muted/50 rounded p-2">
          {response.explanation}
        </p>
      )}
    </div>
  );
}

export function RoadmapSection({ episodeId }: { episodeId: string }) {
  const router = useRouter();
  const [roadmap, setRoadmap] = useState<RoadmapResult | null>(null);
  const [starting, setStarting] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [selecting, setSelecting] = useState(false);

  const fetchRoadmap = useCallback(async (roadmapId: string) => {
    const res = await fetch(`/api/v1/roadmap/${roadmapId}`);
    if (!res.ok) return null;
    const data: RoadmapResult = await res.json();
    setRoadmap(data);
    return data;
  }, []);

  useEffect(() => {
    if (!roadmap?.roadmap_id) return;
    if (roadmap.status !== "pending" && roadmap.status !== "processing") return;

    const timer = setTimeout(() => {
      fetchRoadmap(roadmap.roadmap_id);
    }, 3000);
    return () => clearTimeout(timer);
  }, [roadmap, fetchRoadmap, retryKey]);

  async function handleGenerate() {
    setStarting(true);
    try {
      const res = await fetch("/api/v1/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ episode_id: episodeId }),
      });
      if (!res.ok) return;
      const created = await res.json();
      setRoadmap({
        roadmap_id: created.id,
        episode_id: episodeId,
        status: created.status,
        triggering_question: null,
        intent_analysis: null,
        pattern_a: null,
        pattern_c: null,
        score: null,
        score_diff_points: null,
        selected_response_id: null,
      });
      setRetryKey((k) => k + 1);
    } finally {
      setStarting(false);
    }
  }

  async function handleSelect(responseId: string) {
    if (!roadmap) return;
    setSelecting(true);
    try {
      const res = await fetch(`/api/v1/roadmap/${roadmap.roadmap_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected_response_id: responseId }),
      });
      if (!res.ok) return;
      setRoadmap({ ...roadmap, selected_response_id: responseId });
    } finally {
      setSelecting(false);
    }
  }

  const isProcessing =
    roadmap && (roadmap.status === "pending" || roadmap.status === "processing");

  return (
    <div className="flex flex-col gap-4">
      {!roadmap && (
        <Button onClick={handleGenerate} disabled={starting} className="w-full" size="lg">
          <Sparkles className="size-4" />
          {starting ? "生成中..." : "ロードマップを生成する"}
        </Button>
      )}

      {isProcessing && (
        <div className="flex flex-col gap-4">
          <div className="text-center py-6 flex flex-col items-center gap-2">
            <div className="text-muted-foreground">AIが理想の受け答えを考えています...</div>
          </div>
          {[...Array(2)].map((_, i) => (
            <div key={i} className="rounded-lg border p-4 flex flex-col gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          ))}
        </div>
      )}

      {roadmap?.status === "error" && (
        <div className="flex flex-col items-center gap-4 py-8">
          <p className="text-destructive text-sm text-center">
            ロードマップの生成に失敗しました。もう一度お試しください。
          </p>
          <Button variant="outline" onClick={handleGenerate}>
            <RefreshCw className="size-4 mr-1" />
            再試行
          </Button>
        </div>
      )}

      {roadmap?.status === "done" && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">💬 何と言われたか</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {roadmap.triggering_question}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">🎯 相手の意図分析</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-1">
                {(roadmap.intent_analysis ?? "")
                  .split("\n")
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .map((line, i) => (
                    <li key={i} className="text-sm text-muted-foreground">
                      · {line.replace(/^[・•\-]\s*/, "")}
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>

          {roadmap.score !== null && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">📈 スコア</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{roadmap.score}</span>
                  <span className="text-sm text-muted-foreground">/ 100</span>
                </div>
                {roadmap.score_diff_points && roadmap.score_diff_points.length > 0 && (
                  <ul className="flex flex-col gap-1">
                    {roadmap.score_diff_points.map((point, i) => (
                      <li key={i} className="text-sm text-muted-foreground">
                        · {point}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">✅ 一般的な最適解</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {roadmap.pattern_a?.responses.map((r) => (
                <ResponseCard
                  key={r.id}
                  response={r}
                  selected={roadmap.selected_response_id === r.id}
                  onSelect={() => !selecting && handleSelect(r.id)}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">🙋 設定を反映した回答例</CardTitle>
              <CardAction>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => router.push("/settings/profile")}
                >
                  <Settings className="size-3" />
                  設定を編集
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {roadmap.pattern_c?.responses.map((r) => (
                <ResponseCard
                  key={r.id}
                  response={r}
                  selected={roadmap.selected_response_id === r.id}
                  onSelect={() => !selecting && handleSelect(r.id)}
                />
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
