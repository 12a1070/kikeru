import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "認証が必要です" } },
      { status: 401 }
    );
  }

  const { data, error } = await supabase
    .from("episodes")
    .select("id, title, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "一覧の取得に失敗しました" } },
      { status: 500 }
    );
  }

  return NextResponse.json({ episodes: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "認証が必要です" } },
      { status: 401 }
    );
  }

  const body = await request.json();
  const { title, situation, source_type } = body;

  if (!situation || typeof situation !== "string" || situation.trim() === "") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "エピソードの内容は必須です" } },
      { status: 400 }
    );
  }

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const autoTitle =
    title ||
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const { data: episode, error: insertError } = await supabase
    .from("episodes")
    .insert({
      user_id: user.id,
      title: autoTitle,
      situation: situation.trim(),
      source_type: source_type === "transcript" ? "transcript" : "manual",
      status: "pending",
    })
    .select("id, title, status, created_at")
    .single();

  if (insertError || !episode) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "エピソードの作成に失敗しました" } },
      { status: 500 }
    );
  }

  return NextResponse.json(episode, { status: 201 });
}
