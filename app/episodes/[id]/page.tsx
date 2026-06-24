"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, RefreshCw, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type WhatWentWrong = { category: string; description: string };
type WhyItHappened = { cause: string };
type NextStep = { action: string };

type EpisodeResult = {
  episode_id: string;
  title: string;
  status: "pending" | "processing" | "done" | "error";
  what_went_wrong: WhatWentWrong[];
  why_it_happened: WhyItHappened[];
  next_steps: NextStep[];
};

export default function EpisodeResultPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [result, setResult] = useState<EpisodeResult | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const fetchResult = useCallback(async () => {
    const res = await fetch(`/api/v1/episodes/${id}/results`);
    if (res.status === 404) {
      setNotFound(true);
      return null;
    }
    if (!res.ok) return null;
    const data: EpisodeResult = await res.json();
    setResult(data);
    return data;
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
    await fetch(`/api/v1/episodes/${id}`, { method: "DELETE" });
    router.push("/episodes");
  }

  const isProcessing =
    !notFound && (!result || result.status === "pending" || result.status === "processing");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={() => router.push("/episodes")}>
            <ChevronLeft className="size-4" />
            戻る
          </Button>
          <h1 className="font-bold truncate">{result?.title ?? "振り返り"}</h1>
        </div>
        <div className="flex items-center gap-2">
          {result?.status === "done" && (
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCw className="size-4 mr-1" />
              再分析
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="ghost" size="sm" />}>
              <Trash2 className="size-4" />
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>振り返りを削除しますか？</AlertDialogTitle>
                <AlertDialogDescription>
                  この操作は取り消せません。
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>キャンセル</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>削除</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-6">
        {notFound && (
          <div className="flex flex-col items-center gap-4 py-12">
            <p className="text-muted-foreground text-sm">振り返りが見つかりません</p>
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
            <div className="rounded-lg border p-4 flex flex-col gap-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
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

        {result?.status === "done" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 flex items-center justify-center text-xs font-bold">
                    1
                  </span>
                  何がまずかったか
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {result.what_went_wrong.length === 0 && (
                  <p className="text-sm text-muted-foreground">特に問題は見つかりませんでした。</p>
                )}
                {result.what_went_wrong.map((item, idx) => (
                  <div key={idx} className="flex flex-col gap-1">
                    <span className="text-xs font-medium bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 rounded px-2 py-0.5 self-start">
                      {item.category}
                    </span>
                    <p className="text-sm">{item.description}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 flex items-center justify-center text-xs font-bold">
                    2
                  </span>
                  なぜそうなったか
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {result.why_it_happened.map((item, idx) => (
                  <div
                    key={idx}
                    className="text-sm bg-yellow-50 dark:bg-yellow-950/20 rounded p-3"
                  >
                    {item.cause}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 flex items-center justify-center text-xs font-bold">
                    3
                  </span>
                  次回どうするか
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-2">
                  {result.next_steps.map((step, idx) => (
                    <li key={idx} className="text-sm flex gap-2 items-start">
                      <span className="shrink-0 text-green-700 dark:text-green-400">✓</span>
                      <span>{step.action}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
