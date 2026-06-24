import { createServerSupabaseClient } from "@/lib/supabase-server";
import { processEpisode } from "@/lib/episode-processor";
import { after } from "next/server";
import { NextResponse } from "next/server";

export async function POST(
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
    .select("id, status")
    .eq("id", id)
    .single();

  if (!episode) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "エピソードが見つかりません" } },
      { status: 404 }
    );
  }

  if (episode.status === "processing") {
    return NextResponse.json(
      { error: { code: "ALREADY_PROCESSING", message: "既に処理中です" } },
      { status: 409 }
    );
  }

  if (episode.status === "done" || episode.status === "error") {
    await supabase.from("episode_results").delete().eq("episode_id", id);
  }

  await supabase
    .from("episodes")
    .update({ status: "processing", updated_at: new Date().toISOString() })
    .eq("id", id);

  after(async () => {
    await processEpisode(id);
  });

  return NextResponse.json({ status: "processing" });
}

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
    .select("id, status")
    .eq("id", id)
    .single();

  if (!episode) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "エピソードが見つかりません" } },
      { status: 404 }
    );
  }

  return NextResponse.json({ status: episode.status });
}
