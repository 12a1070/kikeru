"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, LogOut } from "lucide-react";

type Meeting = {
  id: string;
  title: string;
  status: "pending" | "processing" | "done" | "error";
  created_at: string;
  question_count: number;
  action_count: number;
};

export default function MeetingsPage() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/meetings")
      .then((res) => res.json())
      .then((data) => {
        setMeetings(data.meetings ?? []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3 flex items-center justify-between">
        <h1 className="font-bold text-lg">KIKERU</h1>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => router.push("/meetings/new")}>
            <Plus className="size-4" />
            新しい会議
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
          <p className="text-muted-foreground text-sm text-center py-8">読み込み中...</p>
        )}
        {!loading && meetings.length === 0 && (
          <div className="text-center py-16 flex flex-col items-center gap-4">
            <p className="text-muted-foreground">まだ会議がありません</p>
            <Button onClick={() => router.push("/meetings/new")}>
              <Plus className="size-4" />
              最初の会議を追加
            </Button>
          </div>
        )}
        {meetings.map((m) => {
          const date = new Date(m.created_at).toLocaleDateString("ja-JP", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          });
          return (
            <Card
              key={m.id}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => router.push(`/meetings/${m.id}`)}
            >
              <CardContent className="py-4">
                <div className="text-xs text-muted-foreground">{date}</div>
                <div className="font-medium mt-0.5">{m.title}</div>
                {m.status === "done" && (
                  <div className="text-xs text-muted-foreground mt-1">
                    疑問: {m.question_count}件　ネクストアクション: {m.action_count}件
                  </div>
                )}
                {(m.status === "pending" || m.status === "processing") && (
                  <div className="text-xs text-blue-600 mt-1">AI処理中...</div>
                )}
                {m.status === "error" && (
                  <div className="text-xs text-destructive mt-1">処理に失敗しました</div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </main>
    </div>
  );
}
