import { NextResponse } from "next/server";

type ErrorCode =
  | "UNAUTHORIZED"
  | "NOT_FOUND"
  | "MEETING_NOT_FOUND"
  | "ALREADY_PROCESSING"
  | "AI_PROCESS_FAILED"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR";

export function apiError(code: ErrorCode, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}
