import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;

  const { data: episode } = await supabase
    .from("episodes")
    .select("id, title, status")
    .eq("id", id)
    .single();

  if (!episode) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "エピソードが見つかりません" } },
      { status: 404 }
    );
  }

  if (episode.status === "pending" || episode.status === "processing") {
    return NextResponse.json({ status: episode.status });
  }

  const { data: result } = await supabase
    .from("episode_results")
    .select("*")
    .eq("episode_id", id)
    .single();

  return NextResponse.json({
    episode_id: id,
    title: episode.title,
    status: episode.status,
    what_went_wrong: result?.what_went_wrong ?? [],
    why_it_happened: result?.why_it_happened ?? [],
    next_steps: result?.next_steps ?? [],
  });
}
