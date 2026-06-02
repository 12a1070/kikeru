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

  const { data, error } = await supabase
    .from("meetings")
    .select("id, title, transcript, status, created_at, memos(id, content, created_at)")
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "会議が見つかりません" } },
      { status: 404 }
    );
  }

  return NextResponse.json({
    id: data.id,
    title: data.title,
    transcript: data.transcript,
    status: data.status,
    created_at: data.created_at,
    memos: data.memos ?? [],
  });
}

export async function DELETE(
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

  const { data: existing } = await supabase
    .from("meetings")
    .select("id")
    .eq("id", id)
    .single();

  if (!existing) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "会議が見つかりません" } },
      { status: 404 }
    );
  }

  const { error } = await supabase.from("meetings").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "会議の削除に失敗しました" } },
      { status: 500 }
    );
  }

  return new NextResponse(null, { status: 204 });
}
