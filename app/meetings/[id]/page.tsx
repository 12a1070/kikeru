"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, RefreshCw } from "lucide-react";
import { DeleteMeetingDialog } from "@/components/features/meeting/DeleteMeetingDialog";

type QuestionAnswer = {
  memo: string;
  type: "word" | "flow";
  context: string;
  explanation: string;
};

type Task = {
  id: string;
  task: string;
  deadline?: string;
  completed: boolean;
};

type NextActions = {
  my_tasks: Task[];
  confirm_tasks: Task[];
};

type Summary = {
  decided: string[];
  pending: string[];
};

type TopicFlow = {
  topic: string;
  result: string;
};

type Reflection = {
  quote: string;
  speaker: string;
  interpretation: string;
  self_check: string;
};

type MeetingResult = {
  meeting_id: string;
  status: "pending" | "processing" | "done" | "error";
  memos: string[];
  topic_flow: TopicFlow[];
  question_answers: QuestionAnswer[];
  reflections: Reflection[];
  summary: Summary | null;
  next_actions: NextActions | null;
};

type MeetingInfo = {
  id: string;
  title: string;
};

type EnhancedResult = {
  explanation: string;
  context?: string;
};

function ExplanationText({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) {
    return <p className="text-sm text-muted-foreground">{text}</p>;
  }
  return (
    <ul className="flex flex-col gap-1">
      {lines.map((line, i) => (
        <li key={i} className="text-sm text-muted-foreground flex gap-1.5 items-start">
          <span className="shrink-0 mt-0.5">·</span>
          <span>{line.replace(/^[・•\-]\s*/, "")}</span>
        </li>
      ))}
    </ul>
  );
}

export default function MeetingResultPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [result, setResult] = useState<MeetingResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [meetingInfo, setMeetingInfo] = useState<MeetingInfo | null>(null);
  const [enhanced, setEnhanced] = useState<Record<string, EnhancedResult>>({});
  const [enhancing, setEnhancing] = useState<Record<string, boolean>>({});
  const [retryKey, setRetryKey] = useState(0);
  const [selfCheckShown, setSelfCheckShown] = useState<Record<number, boolean>>({});

  const fetchResult = useCallback(async () => {
    const res = await fetch(`/api/v1/meetings/${id}/results`);
    if (res.status === 404) { setNotFound(true); return null; }
    if (!res.ok) return null;
    const data: MeetingResult = await res.json();
    setResult(data);
    return data;
  }, [id]);

  useEffect(() => {
    fetch(`/api/v1/meetings/${id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.id) setMeetingInfo({ id: data.id, title: data.title });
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
    await fetch(`/api/v1/meetings/${id}/process`, { method: "POST" });
    setRetryKey((k) => k + 1);
  }

  async function handleEnhance(memo: string) {
    setEnhancing((prev) => ({ ...prev, [memo]: true }));
    try {
      const res = await fetch(`/api/v1/meetings/${id}/enhance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memo }),
      });
      if (res.ok) {
        const data: EnhancedResult = await res.json();
        setEnhanced((prev) => ({ ...prev, [memo]: data }));
      }
    } finally {
      setEnhancing((prev) => ({ ...prev, [memo]: false }));
    }
  }

  async function handleToggleTask(taskId: string, completed: boolean) {
    await fetch(`/api/v1/meetings/${id}/next-actions/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });

    setResult((prev) => {
      if (!prev?.next_actions) return prev;
      return {
        ...prev,
        next_actions: {
          my_tasks: prev.next_actions.my_tasks.map((t) =>
            t.id === taskId ? { ...t, completed } : t
          ),
          confirm_tasks: prev.next_actions.confirm_tasks.map((t) =>
            t.id === taskId ? { ...t, completed } : t
          ),
        },
      };
    });
  }

  const isProcessing =
    !notFound && (!result || result.status === "pending" || result.status === "processing");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={() => router.push("/meetings")}>
            <ChevronLeft className="size-4" />
            戻る
          </Button>
          <h1 className="font-bold truncate">{meetingInfo?.title ?? "会議結果"}</h1>
        </div>
        <div className="flex items-center gap-2">
          {result?.status === "done" && (
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCw className="size-4 mr-1" />
              再処理
            </Button>
          )}
          {meetingInfo && (
            <DeleteMeetingDialog
              meetingId={meetingInfo.id}
              meetingTitle={meetingInfo.title}
            />
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-6">
        {notFound && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-muted-foreground text-sm">会議が見つかりません</p>
            <Button variant="outline" onClick={() => router.push("/meetings")}>
              会議一覧へ戻る
            </Button>
          </div>
        )}

        {isProcessing && (
          <div className="flex flex-col gap-4">
            <div className="text-center py-8 flex flex-col items-center gap-2">
              <div className="text-muted-foreground">AIが処理中です...</div>
              <div className="text-xs text-muted-foreground">しばらくお待ちください</div>
            </div>
            <div className="rounded-lg border p-4 flex flex-col gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
            <div className="rounded-lg border p-4 flex flex-col gap-3">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        )}

        {result?.status === "error" && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-destructive text-sm text-center">
              AI処理に失敗しました。もう一度お試しください。
            </p>
            <Button variant="outline" onClick={handleRetry}>
              <RefreshCw className="size-4 mr-1" />
              再試行
            </Button>
          </div>
        )}

        {result?.status === "done" && (
          <>
            {result.memos.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">会議中のメモ</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="flex flex-col gap-2">
                    {result.memos.map((memo, idx) => (
                      <li key={idx} className="text-sm flex gap-2 items-start">
                        <span className="shrink-0 text-xs bg-blue-100 text-blue-700 rounded px-1.5 py-0.5 dark:bg-blue-900/30 dark:text-blue-400">
                          メモ
                        </span>
                        {memo}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {result.topic_flow?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">話題の流れ</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="flex flex-col gap-2">
                    {result.topic_flow.map((item, idx) => (
                      <li key={idx} className="flex gap-3 items-start text-sm">
                        <span className="shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium">
                          {idx + 1}
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{item.topic}</span>
                          <span className="text-xs text-muted-foreground">→ {item.result}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            )}

            {result.reflections?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">ふりかえり（相手の意図を理解する）</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col divide-y">
                  {result.reflections.map((r, idx) => (
                    <div
                      key={idx}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col gap-2"
                    >
                      <blockquote className="border-l-2 pl-3 text-sm italic text-muted-foreground">
                        {r.speaker}「{r.quote}」
                      </blockquote>
                      <div className="text-sm bg-blue-50 dark:bg-blue-950/30 rounded p-2 text-blue-900 dark:text-blue-200">
                        💡 {r.interpretation}
                      </div>
                      {selfCheckShown[idx] ? (
                        <div className="text-sm text-muted-foreground bg-muted/50 rounded p-2">
                          🔍 {r.self_check}
                        </div>
                      ) : (
                        <div className="flex justify-end">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() =>
                              setSelfCheckShown((prev) => ({ ...prev, [idx]: true }))
                            }
                          >
                            自分の受け取り方を振り返る
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {result.question_answers.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">疑問の解消</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col divide-y">
                  {result.question_answers.map((qa, idx) => {
                    const enh = enhanced[qa.memo];
                    return (
                      <div
                        key={idx}
                        className="py-4 first:pt-0 last:pb-0 flex flex-col gap-2"
                      >
                        <div className="font-medium text-sm">[?] {qa.memo}</div>
                        <ExplanationText text={enh?.explanation ?? qa.explanation} />
                        {(enh?.context ?? qa.context) && (
                          <blockquote className="border-l-2 pl-3 text-xs text-muted-foreground italic">
                            {enh?.context ?? qa.context}
                          </blockquote>
                        )}
                        <div className="flex justify-end">
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => handleEnhance(qa.memo)}
                            disabled={!!enhancing[qa.memo] || !!enh}
                          >
                            {enhancing[qa.memo]
                              ? "処理中..."
                              : enh
                              ? "詳細表示済み"
                              : "もっと詳しく"}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {result.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">議事録</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {result.summary.decided.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-1.5">
                        決定事項
                      </div>
                      <ul className="flex flex-col gap-1">
                        {result.summary.decided.map((item, i) => (
                          <li key={i} className="text-sm flex gap-2 items-start">
                            <span className="shrink-0 text-xs bg-green-100 text-green-700 rounded px-1.5 py-0.5 dark:bg-green-900/30 dark:text-green-400">
                              決定
                            </span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.summary.pending.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-1.5">
                        保留事項
                      </div>
                      <ul className="flex flex-col gap-1">
                        {result.summary.pending.map((item, i) => (
                          <li key={i} className="text-sm flex gap-2 items-start">
                            <span className="shrink-0 text-xs bg-yellow-100 text-yellow-700 rounded px-1.5 py-0.5 dark:bg-yellow-900/30 dark:text-yellow-400">
                              保留
                            </span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {result.next_actions && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">ネクストアクション</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {result.next_actions.my_tasks.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-2">
                        自分がやること
                      </div>
                      <ul className="flex flex-col gap-2">
                        {result.next_actions.my_tasks.map((task) => (
                          <li key={task.id} className="flex items-start gap-2">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={(e) =>
                                handleToggleTask(task.id, e.target.checked)
                              }
                              className="mt-0.5 size-4 shrink-0 cursor-pointer"
                            />
                            <span
                              className={`text-sm ${
                                task.completed
                                  ? "line-through text-muted-foreground"
                                  : ""
                              }`}
                            >
                              {task.task}
                              {task.deadline && (
                                <span className="ml-2 text-xs text-muted-foreground">
                                  （〜{task.deadline}）
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.next_actions.confirm_tasks.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-2">
                        相手に確認すること
                      </div>
                      <ul className="flex flex-col gap-2">
                        {result.next_actions.confirm_tasks.map((task) => (
                          <li key={task.id} className="flex items-start gap-2">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={(e) =>
                                handleToggleTask(task.id, e.target.checked)
                              }
                              className="mt-0.5 size-4 shrink-0 cursor-pointer"
                            />
                            <span
                              className={`text-sm ${
                                task.completed
                                  ? "line-through text-muted-foreground"
                                  : ""
                              }`}
                            >
                              {task.task}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </main>
    </div>
  );
}
