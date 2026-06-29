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

const TRANSCRIPT_SYSTEM_PROMPT = `あなたはコミュニケーションの振り返りを支援するAIアシスタントです。
会議のトランスクリプト（文字起こし）を受け取り、以下の3ステップを順番に実行してください。

【ステップ1: 誤字修正】
トランスクリプト内の音声認識による誤変換・誤字を修正してください。意味が通る自然な日本語に直してください。

【ステップ2: 気になる箇所の抽出】
トランスクリプトから、コミュニケーション上の課題や気づきにつながる箇所を抽出してください。
- 認識のズレが生じた場面
- 相手の意図を汲み取れなかった場面
- 前提の共有が不足していた場面
- 不適切な発言や言い方が問題になった場面
- 相手の期待と自分の理解にギャップがあった場面

【ステップ3: 5軸分析】
抽出した内容をもとに、以下の5軸で整理してJSON形式のみで出力してください。
説明文・コードブロック記号は不要です。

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
      .select("situation, source_type")
      .eq("id", episodeId)
      .single();

    if (!episode) throw new Error("Episode not found");

    const isTranscript = episode.source_type === "transcript";
    const systemPrompt = isTranscript ? TRANSCRIPT_SYSTEM_PROMPT : EPISODE_SYSTEM_PROMPT;
    const userPrompt = isTranscript
      ? `【トランスクリプト】\n${episode.situation}`
      : `【エピソード】\n${episode.situation}`;

    const model = getFlashModel();
    const result = await generateWithRetry(() =>
      model.generateContent([{ text: systemPrompt }, { text: userPrompt }])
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
