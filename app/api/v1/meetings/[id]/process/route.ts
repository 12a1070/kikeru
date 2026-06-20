import { createServerSupabaseClient } from "@/lib/supabase-server";
import { processMeeting } from "@/lib/ai-processor";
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

  const { data: meeting } = await supabase
    .from("meetings")
    .select("id, status")
    .eq("id", id)
    .single();

  if (!meeting) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "会議が見つかりません" } },
      { status: 404 }
    );
  }

  if (meeting.status === "processing") {
    return NextResponse.json(
      { error: { code: "ALREADY_PROCESSING", message: "既に処理中です" } },
      { status: 409 }
    );
  }

  if (meeting.status === "done" || meeting.status === "error") {
    await supabase.from("meeting_results").delete().eq("meeting_id", id);
  }

  await supabase
    .from("meetings")
    .update({ status: "processing", updated_at: new Date().toISOString() })
    .eq("id", id);

  after(async () => {
    await processMeeting(id);
  });

  return NextResponse.json({ status: "processing" });
}
