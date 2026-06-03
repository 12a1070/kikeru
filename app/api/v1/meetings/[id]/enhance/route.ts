import { createServerSupabaseClient } from "@/lib/supabase-server";
import { enhanceMemo } from "@/lib/ai-enhancer";
import { NextResponse } from "next/server";

export async function POST(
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
  const { memo } = await request.json();

  if (!memo) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "memoは必須です" } },
      { status: 400 }
    );
  }

  const { data: meeting } = await supabase
    .from("meetings")
    .select("transcript")
    .eq("id", id)
    .single();

  if (!meeting) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "会議が見つかりません" } },
      { status: 404 }
    );
  }

  const enhanced = await enhanceMemo(meeting.transcript, memo);
  return NextResponse.json({ memo, ...enhanced });
}
