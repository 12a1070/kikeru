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
    .from("meetings")
    .select("id, title, status, created_at, meeting_results(question_answers, next_actions)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "会議一覧の取得に失敗しました" } },
      { status: 500 }
    );
  }

  const meetings = (data ?? []).map((row) => {
    const result = Array.isArray(row.meeting_results)
      ? row.meeting_results[0]
      : row.meeting_results;
    const questionAnswers = result?.question_answers;
    const nextActions = result?.next_actions;
    const question_count = Array.isArray(questionAnswers) ? questionAnswers.length : 0;
    const action_count =
      (Array.isArray(nextActions?.my_tasks) ? nextActions.my_tasks.length : 0) +
      (Array.isArray(nextActions?.confirm_tasks) ? nextActions.confirm_tasks.length : 0);
    return { id: row.id, title: row.title, status: row.status, created_at: row.created_at, question_count, action_count };
  });

  return NextResponse.json({ meetings });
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
  const { title, transcript, memos = [] } = body;

  if (!transcript || typeof transcript !== "string" || transcript.trim() === "") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "transcriptは必須です" } },
      { status: 400 }
    );
  }

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const autoTitle =
    title ||
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const { data: meeting, error: meetingError } = await supabase
    .from("meetings")
    .insert({
      user_id: user.id,
      title: autoTitle,
      transcript: transcript.trim(),
      status: "pending",
    })
    .select("id, title, status, created_at")
    .single();

  if (meetingError || !meeting) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "会議の作成に失敗しました" } },
      { status: 500 }
    );
  }

  const validMemos: string[] = (memos as unknown[])
    .filter((m): m is string => typeof m === "string" && m.trim() !== "")
    .map((m) => m.trim());

  if (validMemos.length > 0) {
    const { error: memoError } = await supabase.from("memos").insert(
      validMemos.map((content) => ({ meeting_id: meeting.id, content }))
    );

    if (memoError) {
      await supabase.from("meetings").delete().eq("id", meeting.id);
      return NextResponse.json(
        { error: { code: "INTERNAL_ERROR", message: "メモの保存に失敗しました" } },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(meeting, { status: 201 });
}
