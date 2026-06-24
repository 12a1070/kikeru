import { getFlashModel, extractJson, generateWithRetry } from "./gemini";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const USER_CONTEXT = process.env.USER_CONTEXT?.trim();

const USER_CONTEXT_BLOCK = USER_CONTEXT
  ? `\n\n【ユーザーの背景情報（このユーザー固有の特性・過去の失敗パターン）】\n${USER_CONTEXT}\n上記の特性を踏まえて、このユーザーに固有のパターンとして分析してください。一般論ではなく、このユーザーの過去の失敗パターンと照らし合わせてください。`
  : "";

const EPISODE_SYSTEM_PROMPT = `あなたはASD/ADHD特性を持つ人の行動・コミュニケーションの失敗を分析するAIアシスタントです。
ユーザーが書いたエピソード（出来事の振り返り）を分析し、以下をJSON形式のみで出力してください。
説明文・コードブロック記号は不要です。

【分析の観点】
ASD特性: 暗黙のルール理解困難、文脈読み取り困難、感情認識困難、一方向的なコミュニケーション、前提の思い込み
ADHD特性: 衝動的な発言、注意の切り替え困難、話題の飛躍、優先順位の誤り

【出力ルール】
- what_went_wrongは失敗・まずかった点を特性ごとに分類する。各itemのcategoryはASD/ADHDのどの特性か、descriptionは何がまずかったかを具体的に書く。
- why_it_happenedは構造的な原因を説明する。「〇〇という特性があるため、〜という状況で〜が起きやすい」という形で説明する。
- next_stepsは次回同じ状況で実行できる具体的な行動を3〜5個挙げる。「〜する」「〜を確認してから話す」のような実行可能レベルで書く。曖昧な表現は禁止。

出力スキーマ:
{
  "what_went_wrong": [{"category": "ASD: 暗黙のルール理解困難 | ASD: 感情認識困難 | ASD: 前提の思い込み | ASD: 文脈読み取り困難 | ADHD: 衝動的な発言 | ADHD: 注意の切り替え困難 | その他", "description": "何がまずかったかの説明"}],
  "why_it_happened": [{"cause": "構造的な原因の説明"}],
  "next_steps": [{"action": "次回の具体的な行動"}]
}${USER_CONTEXT_BLOCK}`;

type WhatWentWrong = { category: string; description: string };
type WhyItHappened = { cause: string };
type NextStep = { action: string };

type EpisodeResult = {
  what_went_wrong: WhatWentWrong[];
  why_it_happened: WhyItHappened[];
  next_steps: NextStep[];
};

export async function processEpisode(episodeId: string): Promise<void> {
  try {
    const { data: episode } = await supabaseAdmin
      .from("episodes")
      .select("content")
      .eq("id", episodeId)
      .single();

    if (!episode) throw new Error("Episode not found");

    const userPrompt = `【エピソード】\n${episode.content}`;

    const model = getFlashModel();
    const result = await generateWithRetry(() =>
      model.generateContent([{ text: EPISODE_SYSTEM_PROMPT }, { text: userPrompt }])
    );

    const parsed: EpisodeResult = JSON.parse(extractJson(result.response.text()));

    await supabaseAdmin.from("episode_results").insert({
      episode_id: episodeId,
      what_went_wrong: parsed.what_went_wrong ?? [],
      why_it_happened: parsed.why_it_happened ?? [],
      next_steps: parsed.next_steps ?? [],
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
