import { createServerSupabaseClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; task_id: string }> }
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

  const { id, task_id } = await params;
  const { completed } = await request.json();

  if (typeof completed !== "boolean") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "completedはboolean必須です" } },
      { status: 400 }
    );
  }

  const { data: result } = await supabase
    .from("meeting_results")
    .select("next_actions")
    .eq("meeting_id", id)
    .single();

  if (!result) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "処理結果が見つかりません" } },
      { status: 404 }
    );
  }

  const nextActions = result.next_actions as {
    my_tasks: { id: string; completed: boolean }[];
    confirm_tasks: { id: string; completed: boolean }[];
  };

  const myIdx = nextActions.my_tasks.findIndex((t) => t.id === task_id);
  const confirmIdx = nextActions.confirm_tasks.findIndex((t) => t.id === task_id);

  if (myIdx === -1 && confirmIdx === -1) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "タスクが見つかりません" } },
      { status: 404 }
    );
  }

  if (myIdx !== -1) {
    nextActions.my_tasks[myIdx].completed = completed;
  } else {
    nextActions.confirm_tasks[confirmIdx].completed = completed;
  }

  await supabase
    .from("meeting_results")
    .update({ next_actions: nextActions })
    .eq("meeting_id", id);

  return NextResponse.json({ meeting_id: id, task_id, completed });
}
