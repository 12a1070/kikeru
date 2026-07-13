"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, LogOut, MessageSquare, Settings } from "lucide-react";

type Episode = {
  id: string;
  title: string;
  status: "pending" | "processing" | "done" | "error";
  created_at: string;
};

export default function EpisodesPage() {
  const router = useRouter();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    fetch("/api/v1/episodes")
      .then((res) => {
        if (!res.ok) throw new Error("fetch failed");
        return res.json();
      })
      .then((data) => {
        setEpisodes(data.episodes ?? []);
        setLoading(false);
      })
      .catch(() => {
        setFetchError(true);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3 flex items-center justify-between">
        <h1 className="font-bold text-lg">KIKERU</h1>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => router.push("/meetings")}
          >
            <MessageSquare className="size-4" />
            会議
          </Button>
          <Button size="sm" onClick={() => router.push("/episodes/new")}>
            <Plus className="size-4" />
            新しいエピソード
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => router.push("/settings/profile")}
          >
            <Settings className="size-4" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              await fetch("/api/v1/auth/logout", { method: "POST" });
              router.push("/login");
            }}
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-3">
        {loading && (
          <>
            {[...Array(3)].map((_, i) => (
              <div key={i} className="rounded-lg border p-4 flex flex-col gap-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-48" />
              </div>
            ))}
          </>
        )}
        {!loading && fetchError && (
          <p className="text-destructive text-sm text-center py-8">
            一覧の取得に失敗しました。ページを再読み込みしてください。
          </p>
        )}
        {!loading && !fetchError && episodes.length === 0 && (
          <div className="text-center py-16 flex flex-col items-center gap-4">
            <p className="text-muted-foreground">まだエピソードがありません</p>
            <Button onClick={() => router.push("/episodes/new")}>
              <Plus className="size-4" />
              最初のエピソードを記録
            </Button>
          </div>
        )}
        {episodes.map((ep) => {
          const date = new Date(ep.created_at).toLocaleDateString("ja-JP", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          });
          return (
            <Card
              key={ep.id}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => router.push(`/episodes/${ep.id}`)}
            >
              <CardContent className="py-4">
                <div className="text-xs text-muted-foreground">{date}</div>
                <div className="font-medium mt-0.5">{ep.title}</div>
                {(ep.status === "pending" || ep.status === "processing") && (
                  <div className="text-xs text-blue-600 mt-1">AI分析中...</div>
                )}
                {ep.status === "error" && (
                  <div className="text-xs text-destructive mt-1">分析に失敗しました</div>
                )}
                {ep.status === "done" && (
                  <div className="text-xs text-muted-foreground mt-1">分析済み</div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </main>
    </div>
  );
}
