"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardAction } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, Sparkles, RefreshCw, Settings, ThumbsUp, ThumbsDown } from "lucide-react";

type ResponseCandidate = {
  id: string;
  text: string;
  explanation: string;
};

type Pattern = {
  responses: ResponseCandidate[];
};

type ResponseFeedback = {
  response_id: string;
  reaction: "can_say" | "hard";
  note: string | null;
};

type RoadmapResult = {
  roadmap_id: string;
  episode_id: string;
  status: "pending" | "processing" | "done" | "error";
  triggering_question: string | null;
  my_actual_response: string | null;
  intent_analysis: string | null;
  intent_evidence: string | null;
  future_check: string | null;
  pattern_a: Pattern | null;
  pattern_c: Pattern | null;
  score: number | null;
  score_diff_points: string[] | null;
  selected_response_id: string | null;
  feedback: ResponseFeedback[];
  summary: string | null;
};

function BulletList({ text }: { text: string | null }) {
  const lines = (text ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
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

function ResponseCard({
  response,
  selected,
  onSelect,
  feedback,
  showFeedback,
  onSubmitFeedback,
}: {
  response: ResponseCandidate;
  selected: boolean;
  onSelect: () => void;
  feedback?: ResponseFeedback;
  showFeedback: boolean;
  onSubmitFeedback?: (reaction: "can_say" | "hard", note: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [pendingReaction, setPendingReaction] = useState<"can_say" | "hard" | null>(null);
  const [note, setNote] = useState("");

  function startFeedback(reaction: "can_say" | "hard") {
    setPendingReaction(reaction);
    setFeedbackOpen(true);
  }

  function submit() {
    if (!pendingReaction) return;
    onSubmitFeedback?.(pendingReaction, note);
    setFeedbackOpen(false);
    setNote("");
    setPendingReaction(null);
  }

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
      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          className="text-xs text-muted-foreground flex items-center gap-1"
          onClick={(e) => {
            e.stopPropagation();
            setOpen((o) => !o);
          }}
        >
          {open ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          解説
        </button>

        {showFeedback && !feedback && (
          <>
            <button
              type="button"
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
              onClick={(e) => {
                e.stopPropagation();
                startFeedback("can_say");
              }}
            >
              <ThumbsUp className="size-3" />
              言えそう
            </button>
            <button
              type="button"
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
              onClick={(e) => {
                e.stopPropagation();
                startFeedback("hard");
              }}
            >
              <ThumbsDown className="size-3" />
              難しい
            </button>
          </>
        )}

        {feedback && (
          <span className="text-xs text-muted-foreground">
            {feedback.reaction === "can_say" ? "👍 言えそう" : "👎 難しい"}
            {feedback.note ? `（${feedback.note}）` : ""}
          </span>
        )}
      </div>
      {open && (
        <p className="text-xs text-muted-foreground bg-muted/50 rounded p-2">
          {response.explanation}
        </p>
      )}
      {feedbackOpen && (
        <div
          className="flex flex-col gap-2 bg-muted/50 rounded p-2"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-xs text-muted-foreground">
            {pendingReaction === "can_say"
              ? "言えそうと思った理由があれば書いてください（任意）"
              : "難しいと思った理由があれば書いてください（任意）"}
          </p>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="text-xs border rounded px-2 py-1 bg-background"
            placeholder="例: この場では緊張して言葉が出なさそう"
          />
          <div className="flex gap-2">
            <Button size="xs" onClick={submit}>
              送信
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                setFeedbackOpen(false);
                setPendingReaction(null);
                setNote("");
              }}
            >
              キャンセル
            </Button>
          </div>
        </div>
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
        my_actual_response: null,
        intent_analysis: null,
        intent_evidence: null,
        future_check: null,
        pattern_a: null,
        pattern_c: null,
        score: null,
        score_diff_points: null,
        selected_response_id: null,
        feedback: [],
        summary: null,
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

  async function handleFeedback(
    response: ResponseCandidate,
    reaction: "can_say" | "hard",
    note: string
  ) {
    if (!roadmap) return;
    const res = await fetch("/api/v1/response-feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roadmap_id: roadmap.roadmap_id,
        response_id: response.id,
        response_text: response.text,
        reaction,
        note,
      }),
    });
    if (!res.ok) return;
    setRoadmap({
      ...roadmap,
      feedback: [
        ...roadmap.feedback,
        { response_id: response.id, reaction, note: note.trim() || null },
      ],
    });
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
              <CardTitle className="text-base">🗣️ 実際にはこう答えた</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {roadmap.my_actual_response}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">🎯 相手の意図分析</CardTitle>
            </CardHeader>
            <CardContent>
              <BulletList text={roadmap.intent_analysis} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">🔍 その意図をどう読み取ったか</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">根拠</p>
                <BulletList text={roadmap.intent_evidence} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">次回、どう確認するか</p>
                <BulletList text={roadmap.future_check} />
              </div>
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
              <CardDescription>
                「{roadmap.triggering_question}」に対する回答例
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {roadmap.pattern_a?.responses.map((r) => (
                <ResponseCard
                  key={r.id}
                  response={r}
                  selected={roadmap.selected_response_id === r.id}
                  onSelect={() => !selecting && handleSelect(r.id)}
                  showFeedback={false}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">🙋 設定を反映した回答例</CardTitle>
              <CardDescription>
                「{roadmap.triggering_question}」に対する回答例
              </CardDescription>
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
                  showFeedback
                  feedback={roadmap.feedback.find((f) => f.response_id === r.id)}
                  onSubmitFeedback={(reaction, note) => handleFeedback(r, reaction, note)}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">📝 要点まとめ</CardTitle>
            </CardHeader>
            <CardContent>
              <BulletList text={roadmap.summary} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
