import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

const VALID_REACTIONS = new Set(["can_say", "hard"]);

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
  const { roadmap_id, response_id, response_text, reaction, note } = body;

  if (
    typeof roadmap_id !== "string" ||
    typeof response_id !== "string" ||
    typeof response_text !== "string" ||
    response_text.trim() === "" ||
    typeof reaction !== "string" ||
    !VALID_REACTIONS.has(reaction)
  ) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "roadmap_id, response_id, response_text, reactionは必須です",
        },
      },
      { status: 400 }
    );
  }

  const { data: roadmap } = await supabase
    .from("roadmaps")
    .select("id")
    .eq("id", roadmap_id)
    .single();

  if (!roadmap) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "ロードマップが見つかりません" } },
      { status: 404 }
    );
  }

  const { data: feedback, error } = await supabase
    .from("response_feedback")
    .insert({
      user_id: user.id,
      roadmap_id,
      response_id,
      response_text,
      reaction,
      note: typeof note === "string" && note.trim() !== "" ? note.trim() : null,
    })
    .select("id, reaction, note")
    .single();

  if (error || !feedback) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "フィードバックの保存に失敗しました" } },
      { status: 500 }
    );
  }

  return NextResponse.json(feedback, { status: 201 });
}
