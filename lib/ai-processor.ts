import { v4 as uuidv4 } from "uuid";
import { getFlashModel, SYSTEM_PROMPT, extractJson, generateWithRetry } from "./gemini";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type QuestionAnswer = {
  memo: string;
  type: "word" | "flow";
  context: string;
  explanation: string;
};

type Summary = {
  decided: string[];
  pending: string[];
};

type NextActions = {
  my_tasks: { id: string; task: string; deadline: string; completed: boolean }[];
  confirm_tasks: { id: string; task: string; completed: boolean }[];
};

type TopicFlow = {
  topic: string;
  result: string;
};

type Reflection = {
  quote: string;
  speaker: string;
  interpretation: string;
  self_check: string;
};

type GeminiResult = {
  topic_flow: TopicFlow[];
  question_answers: QuestionAnswer[];
  reflections: Reflection[];
  summary: Summary;
  next_actions: NextActions;
};

function assignTaskIds(nextActions: NextActions): NextActions {
  return {
    my_tasks: nextActions.my_tasks.map((t) => ({ ...t, id: t.id || uuidv4() })),
    confirm_tasks: nextActions.confirm_tasks.map((t) => ({ ...t, id: t.id || uuidv4() })),
  };
}

export async function processMeeting(meetingId: string): Promise<void> {
  try {
    const { data: meeting } = await supabaseAdmin
      .from("meetings")
      .select("transcript, memos(content)")
      .eq("id", meetingId)
      .single();

    if (!meeting) throw new Error("Meeting not found");

    const memos = (meeting.memos as { content: string }[]).map((m) => m.content);
    const userPrompt = `【トランスクリプト】\n${meeting.transcript}\n【メモ（わからなかったこと）】\n${memos.join("\n")}`;

    const model = getFlashModel();
    const result = await generateWithRetry(() =>
      model.generateContent([{ text: SYSTEM_PROMPT }, { text: userPrompt }])
    );

    const parsed: GeminiResult = JSON.parse(extractJson(result.response.text()));
    parsed.next_actions = assignTaskIds(parsed.next_actions);

    await supabaseAdmin.from("meeting_results").insert({
      meeting_id: meetingId,
      topic_flow: parsed.topic_flow ?? [],
      question_answers: parsed.question_answers,
      reflections: parsed.reflections ?? [],
      summary: parsed.summary,
      next_actions: parsed.next_actions,
      processed_by: "gemini",
    });

    await supabaseAdmin
      .from("meetings")
      .update({ status: "done", updated_at: new Date().toISOString() })
      .eq("id", meetingId);
  } catch (err) {
    console.error("[ai-processor] error:", err);
    await supabaseAdmin
      .from("meetings")
      .update({ status: "error", updated_at: new Date().toISOString() })
      .eq("id", meetingId);
  }
}
