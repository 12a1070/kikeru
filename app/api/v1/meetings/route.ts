import { createServerSupabaseClient } from "@/lib/supabase-server";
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
