import { getFlashModel, extractJson, generateWithRetry } from "./gemini";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type AnalysisAxis = {
  label: string;
  content: string;
};

type EpisodeAnalysis = {
  what: AnalysisAxis;
  whom: AnalysisAxis;
  result: AnalysisAxis;
  why: AnalysisAxis;
  how: AnalysisAxis;
};

const EPISODE_SYSTEM_PROMPT = `あなたはコミュニケーションの振り返りを支援するAIアシスタントです。
エピソード（出来事の記録）を分析し、以下の5軸で整理してJSON形式のみで出力してください。
説明文・コードブロック記号は不要です。

【分析5軸】
1. What: 何が起きたか（事実の整理）
2. Whom: 誰とのやりとりか（関係者と役割）
3. Result: どうなったか（結果・現状）
4. Why: なぜそうなったか（背景・要因の推測）
5. How: 次にどうするか（具体的なアクション）

【出力ルール】
- 各軸のcontentは「・」始まりの箇条書き2〜4行を1つの文字列で返す。JSON配列は禁止。
- Howは「継続的に〜する」「意識する」のような曖昧な表現は禁止。具体的なアクションにする。
- 推測や解釈にはその旨を明記する（「〜の可能性がある」「〜と考えられる」）。

出力スキーマ:
{
  "what": {"label": "何が起きたか", "content": ""},
  "whom": {"label": "誰とのやりとりか", "content": ""},
  "result": {"label": "どうなったか", "content": ""},
  "why": {"label": "なぜそうなったか", "content": ""},
  "how": {"label": "次にどうするか", "content": ""}
}`;

export async function processEpisode(episodeId: string): Promise<void> {
  try {
    const { data: episode } = await supabaseAdmin
      .from("episodes")
      .select("situation")
      .eq("id", episodeId)
      .single();

    if (!episode) throw new Error("Episode not found");

    const userPrompt = `【エピソード】\n${episode.situation}`;

    const model = getFlashModel();
    const result = await generateWithRetry(() =>
      model.generateContent([{ text: EPISODE_SYSTEM_PROMPT }, { text: userPrompt }])
    );

    const parsed: EpisodeAnalysis = JSON.parse(extractJson(result.response.text()));

    await supabaseAdmin.from("episode_results").insert({
      episode_id: episodeId,
      analysis: parsed,
      processed_by: "gemini",
    });

    await supabaseAdmin
      .from("episodes")
      .update({ status: "done", updated_at: new Date().toISOString() })
      .eq("id", episodeId);
  } catch (err) {
    console.error("[episode-processor] error:", err);
    await supabaseAdmin
      .from("episodes")
      .update({ status: "error", updated_at: new Date().toISOString() })
      .eq("id", episodeId);
  }
}
