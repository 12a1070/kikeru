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

  const { data: meeting } = await supabase
    .from("meetings")
    .select("id, status, memos(content)")
    .eq("id", id)
    .single();

  if (!meeting) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "会議が見つかりません" } },
      { status: 404 }
    );
  }

  if (meeting.status === "pending" || meeting.status === "processing") {
    return NextResponse.json({ status: meeting.status });
  }

  const { data: result } = await supabase
    .from("meeting_results")
    .select("*")
    .eq("meeting_id", id)
    .single();

  const memos = ((meeting as { memos?: { content: string }[] }).memos ?? []).map(
    (m) => m.content
  );

  return NextResponse.json({
    meeting_id: id,
    status: meeting.status,
    processed_by: result?.processed_by ?? "gemini",
    memos,
    topic_flow: result?.topic_flow ?? [],
    question_answers: result?.question_answers ?? [],
    reflections: result?.reflections ?? [],
    summary: result?.summary ?? null,
    next_actions: result?.next_actions ?? null,
  });
}
