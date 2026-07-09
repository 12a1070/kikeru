import { createServerSupabaseClient } from "@/lib/supabase-server";
import { DEFAULT_USER_PROFILE } from "@/lib/user-profile-defaults";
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
    .from("user_profiles")
    .select("strengths, challenges, preferences")
    .eq("user_id", user.id)
    .single();

  if (!error && data) {
    return NextResponse.json(data);
  }

  const { data: created, error: insertError } = await supabase
    .from("user_profiles")
    .insert({
      user_id: user.id,
      ...DEFAULT_USER_PROFILE,
    })
    .select("strengths, challenges, preferences")
    .single();

  if (insertError || !created) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "プロフィールの取得に失敗しました" } },
      { status: 500 }
    );
  }

  return NextResponse.json(created);
}

export async function PATCH(request: Request) {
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
  const { strengths, challenges, preferences } = body;

  const isStringArray = (value: unknown): value is string[] =>
    Array.isArray(value) && value.every((item) => typeof item === "string");

  if (
    !isStringArray(strengths) ||
    !isStringArray(challenges) ||
    !isStringArray(preferences)
  ) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "strengths, challenges, preferences は文字列配列で指定してください",
        },
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("user_profiles")
    .upsert(
      {
        user_id: user.id,
        strengths,
        challenges,
        preferences,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    )
    .select("strengths, challenges, preferences")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "プロフィールの更新に失敗しました" } },
      { status: 500 }
    );
  }

  return NextResponse.json(data);
}
