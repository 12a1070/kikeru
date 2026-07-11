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

  const { data: roadmap } = await supabase
    .from("roadmaps")
    .select("id, episode_id, status")
    .eq("id", id)
    .single();

  if (!roadmap) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "ロードマップが見つかりません" } },
      { status: 404 }
    );
  }

  if (roadmap.status === "pending" || roadmap.status === "processing") {
    return NextResponse.json({ roadmap_id: id, status: roadmap.status });
  }

  const { data: result } = await supabase
    .from("roadmap_results")
    .select(
      "triggering_question, my_actual_response, intent_analysis, intent_evidence, future_check, pattern_a, pattern_c, score, score_diff_points, selected_response_id, summary"
    )
    .eq("roadmap_id", id)
    .single();

  const { data: feedbackRows } = await supabase
    .from("response_feedback")
    .select("response_id, reaction, note")
    .eq("roadmap_id", id);

  return NextResponse.json({
    roadmap_id: id,
    episode_id: roadmap.episode_id,
    status: roadmap.status,
    triggering_question: result?.triggering_question ?? null,
    my_actual_response: result?.my_actual_response ?? null,
    intent_analysis: result?.intent_analysis ?? null,
    intent_evidence: result?.intent_evidence ?? null,
    future_check: result?.future_check ?? null,
    pattern_a: result?.pattern_a ?? null,
    pattern_c: result?.pattern_c ?? null,
    score: result?.score ?? null,
    score_diff_points: result?.score_diff_points ?? null,
    selected_response_id: result?.selected_response_id ?? null,
    feedback: feedbackRows ?? [],
    summary: result?.summary ?? null,
  });
}

export async function PATCH(
  request: Request,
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
  const body = await request.json();
  const { selected_response_id } = body;

  if (
    typeof selected_response_id !== "string" ||
    selected_response_id.trim() === ""
  ) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "selected_response_idは必須です",
        },
      },
      { status: 400 }
    );
  }

  const { data: roadmap } = await supabase
    .from("roadmaps")
    .select("id, status")
    .eq("id", id)
    .single();

  if (!roadmap) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "ロードマップが見つかりません" } },
      { status: 404 }
    );
  }

  if (roadmap.status !== "done") {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "ロードマップの生成が完了していません",
        },
      },
      { status: 400 }
    );
  }

  const { data: existingResult } = await supabase
    .from("roadmap_results")
    .select("pattern_a, pattern_c")
    .eq("roadmap_id", id)
    .single();

  const validIds = new Set([
    ...(existingResult?.pattern_a?.responses ?? []).map(
      (r: { id: string }) => r.id
    ),
    ...(existingResult?.pattern_c?.responses ?? []).map(
      (r: { id: string }) => r.id
    ),
  ]);

  if (!validIds.has(selected_response_id)) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "指定された回答候補が見つかりません",
        },
      },
      { status: 400 }
    );
  }

  const { data: updated, error } = await supabase
    .from("roadmap_results")
    .update({ selected_response_id })
    .eq("roadmap_id", id)
    .select("selected_response_id")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "選択の保存に失敗しました" } },
      { status: 500 }
    );
  }

  return NextResponse.json({
    roadmap_id: id,
    selected_response_id: updated.selected_response_id,
  });
}
