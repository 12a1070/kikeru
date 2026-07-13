"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, Plus, X } from "lucide-react";

type Profile = {
  strengths: string[];
  challenges: string[];
  preferences: string[];
};

function EditableList({
  label,
  description,
  items,
  onChange,
}: {
  label: string;
  description: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  function updateItem(index: number, value: string) {
    const next = [...items];
    next[index] = value;
    onChange(next);
  }

  function removeItem(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function addItem() {
    onChange([...items, ""]);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{label}</label>
      <p className="text-xs text-muted-foreground">{description}</p>
      <div className="flex flex-col gap-2 mt-1">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              value={item}
              onChange={(e) => updateItem(i, e.target.value)}
            />
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => removeItem(i)}
            >
              <X className="size-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={addItem} className="self-start">
          <Plus className="size-4" />
          項目を追加
        </Button>
      </div>
    </div>
  );
}

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/v1/user-profile")
      .then((res) => {
        if (!res.ok) throw new Error("fetch failed");
        return res.json();
      })
      .then((data) => {
        setProfile(data);
        setLoading(false);
      })
      .catch(() => {
        setError("プロフィールの取得に失敗しました");
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/v1/user-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          strengths: profile.strengths.filter((s) => s.trim() !== ""),
          challenges: profile.challenges.filter((s) => s.trim() !== ""),
          preferences: profile.preferences.filter((s) => s.trim() !== ""),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error?.message ?? "プロフィールの更新に失敗しました");
        return;
      }

      const data = await res.json();
      setProfile(data);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ChevronLeft className="size-4" />
          戻る
        </Button>
        <h1 className="font-bold">コミュニケーション設定</h1>
      </header>

      <main className="max-w-2xl mx-auto p-4 flex flex-col gap-6">
        {loading && (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}

        {!loading && error && !profile && (
          <p className="text-destructive text-sm text-center py-8">{error}</p>
        )}

        {!loading && profile && (
          <>
            <EditableList
              label="得意なこと"
              description="コミュニケーションにおいて得意だと感じることを記録します。"
              items={profile.strengths}
              onChange={(strengths) => setProfile({ ...profile, strengths })}
            />
            <EditableList
              label="苦手なこと"
              description="コミュニケーションにおいて苦手だと感じることを記録します。"
              items={profile.challenges}
              onChange={(challenges) => setProfile({ ...profile, challenges })}
            />
            <EditableList
              label="対応方針"
              description="回答例を作る際に優先してほしい方針を記録します。"
              items={profile.preferences}
              onChange={(preferences) => setProfile({ ...profile, preferences })}
            />

            {error && <p className="text-sm text-destructive">{error}</p>}
            {saved && !error && (
              <p className="text-sm text-muted-foreground">保存しました</p>
            )}

            <Button onClick={handleSave} disabled={saving} className="w-full" size="lg">
              {saving ? "保存中..." : "保存する"}
            </Button>
          </>
        )}
      </main>
    </div>
  );
}
