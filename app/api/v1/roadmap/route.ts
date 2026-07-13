import { createServerSupabaseClient } from "@/lib/supabase-server";
import { processRoadmap } from "@/lib/roadmap-processor";
import { after } from "next/server";
import { NextResponse } from "next/server";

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
  const { episode_id } = body;

  if (!episode_id || typeof episode_id !== "string") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "episode_idは必須です" } },
      { status: 400 }
    );
  }

  const { data: episode } = await supabase
    .from("episodes")
    .select("id, status")
    .eq("id", episode_id)
    .single();

  if (!episode) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "エピソードが見つかりません" } },
      { status: 404 }
    );
  }

  if (episode.status !== "done") {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "エピソードの分析が完了していません",
        },
      },
      { status: 400 }
    );
  }

  const { data: roadmap, error: insertError } = await supabase
    .from("roadmaps")
    .insert({
      user_id: user.id,
      episode_id,
      status: "processing",
    })
    .select("id, status, created_at")
    .single();

  if (insertError || !roadmap) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "ロードマップの作成に失敗しました" } },
      { status: 500 }
    );
  }

  after(async () => {
    await processRoadmap(roadmap.id);
  });

  return NextResponse.json(roadmap, { status: 201 });
}
