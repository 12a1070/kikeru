import { getFlashModel, extractJson, generateWithRetry } from "./gemini";
import { DEFAULT_USER_PROFILE } from "./user-profile-defaults";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type ResponseCandidate = {
  id: string;
  text: string;
  explanation: string;
};

type GeneratedPattern = {
  responses: Omit<ResponseCandidate, "id">[];
};

type GenerationResult = {
  triggering_question: string;
  my_actual_response: string;
  intent_analysis: string;
  intent_evidence: string;
  future_check: string;
  pattern_a: GeneratedPattern;
  pattern_c: GeneratedPattern;
  summary: string;
};

type ScoringResult = {
  score: number;
  score_diff_points: string[];
};

const GENERATION_SYSTEM_PROMPT = `あなたはコミュニケーションの振り返りを支援するAIアシスタントです。
エピソードの内容から、相手とのやりとりの中で「自分がどう返せばよかったか」を提示してください。
説明文・コードブロック記号は不要です。JSON形式のみで出力してください。

【ステップ1: 質問と実際の回答の抽出】
エピソードの内容（トランスクリプトの原文が渡されている場合はそれを優先して使う）から、
やりとりの中で象徴的な場面を1つ特定し、以下の2つを抽出する。
- triggering_question: 相手が実際に発した質問・発言。できるだけ原文に近い形で1文にまとめる。
- my_actual_response: その質問・発言に対して、自分が実際に返した発言。できるだけ原文に近い形でまとめる。
原文がそのまま残っていない場合や、実際の回答が record されていない場合は、
内容から再構成した上でその旨が分かるようにする（例:「〜という趣旨の返答をしたと推測される」）。

【指示語の解決（重要）】
triggering_questionの原文に「その」「これ」「この」「それ」などの指示語が含まれ、
何を指しているかが単独では読み取れない場合は、トランスクリプト全体の文脈から指示語の中身を特定し、
発言の直前に括弧書きで補足する。
例:「その振り返りがどういう振り返りができたか」→「（〇〇さんが事前に作成した5軸分析のことを指して）その振り返りがどういう振り返りができたか」
指示語の中身が文脈から特定できない場合は、断定せず「（何を指すか文脈からは特定できない）」と明記する。
この処理はtriggering_questionだけでなく、my_actual_responseに指示語が含まれる場合も同様に行う。

【ステップ2: 意図分析】
ステップ1で特定した発言・質問について、表面的な意味だけでなく、相手が本当に求めていたこと・期待していたことを分析する。

【ステップ2.5: 意図分析の根拠と今後の確認方法】
ステップ2の意図分析について、以下の2点を明示する。
- intent_evidence: 具体的にエピソードのどの部分（5W1Hのうちどの軸の内容か、トランスクリプトのどの発言か）から、
  「相手の意図をこう読み取れる」「実際の回答とズレていた」と判断したのか、根拠を具体的に示す。
  単に「〜と考えられる」で終わらせず、判断の元になった具体的な事実を明記する。
- future_check: 今後、同じような場面に遭遇したときに、相手の意図を汲み取れているか確認するために
  具体的にどう振る舞えばよいか（どんな質問をする、どんな点に注目するなど）を1〜2個提示する。
  「意識する」「気をつける」のような曖昧な表現は禁止。実行可能な具体的な行動にする。

【ステップ3: 一般的な最適解】
ステップ1の発言・質問に対して「こう返すべきだった」という、相手を困惑させたり怒らせたりしない、
社会通念に沿った適切な受け答えの例を2〜3個提示する。ステップ1で抽出した実際の回答とは違う切り口・
違う言い回しになるよう意識する（実際の回答をそのまま繰り返さない）。
相手との関係を壊さない範囲で、できるだけ短く・シンプルな言葉を選ぶ。長く話すより、短く的確に返す方針とする。
各回答例に「なぜその回答を選んだか」「どんな思考プロセスで生成したか」の解説を添える。
解説はユーザーが自分でも同じように考えられるようになることを目的とし、具体的に書く。

【ステップ4: 設定を反映した回答例】
ステップ1の発言・質問に対して、渡された「コミュニケーション設定」の得意なこと・苦手なこと・回答方針を踏まえ、
現実的なベスト回答の例を2〜3個提示する。
発言量を最小限に抑え、かつ自然に見える回答を最優先とする。「黙る」「その場を離れる」のような回避策ではなく、
自然に振る舞える具体的・最小限の言動を出すこと。
「過去に難しいと感じた回答」が渡された場合は、その傾向を踏まえ、同じ言い回し・同じ理由で
実行しづらい回答を繰り返さないようにする。
各回答例に「なぜその回答を選んだか」「どんな思考プロセスで生成したか」の解説を添える。

【ステップ5: 要点まとめ】
この場面全体を通じて、「何に気づけたか」「次にどうすればいいか」を2〜3行で簡潔にまとめる。
一般的な最適解を丸暗記して薄い返事をするのではなく、意図分析の根拠（intent_evidence）と
今後の確認方法（future_check）を踏まえた、この人自身の振り返りとして意味のある内容にする。

【出力ルール】
- triggering_question・my_actual_responseは1〜2文で簡潔にまとめる。JSON配列は禁止。
- intent_analysis・intent_evidenceは「・」始まりの箇条書き2〜4行を1つの文字列で返す。JSON配列は禁止。
- future_check・summaryは「・」始まりの箇条書き1〜3行を1つの文字列で返す。JSON配列は禁止。
- pattern_a・pattern_cのresponsesは2〜3件。各要素はtext（回答本文）とexplanation（解説、箇条書き2〜4行を1つの文字列）を持つ。
- 推測にはその旨を明記する（「〜と考えられる」「〜の可能性がある」）。

出力スキーマ:
{
  "triggering_question": "",
  "my_actual_response": "",
  "intent_analysis": "",
  "intent_evidence": "",
  "future_check": "",
  "pattern_a": {
    "responses": [{"text": "", "explanation": ""}]
  },
  "pattern_c": {
    "responses": [{"text": "", "explanation": ""}]
  },
  "summary": ""
}`;

const SCORING_SYSTEM_PROMPT = `あなたはコミュニケーションの振り返りを支援するAIアシスタントです。
実際にユーザーが返した発言と、AIが提示した回答例（一般的な最適解・設定を反映した回答例）を比較し、差分をスコアで可視化してください。
説明文・コードブロック記号は不要です。JSON形式のみで出力してください。

【スコアの考え方】
- 100点に近いほど、実際の発言が回答例の方向性（相手の意図を汲み取り、簡潔で適切な受け答え）に近い。
- 0点に近いほど、実際の発言が意図とずれていたり、回答例と大きく異なる。
- スコアは実際の発言の「良し悪しの断定」ではなく、あくまで回答例との方向性の一致度を表す。

【出力ルール】
- scoreは0〜100の整数。
- score_diff_pointsは2〜4件。実際の発言と回答例を比較した際の具体的な差分（気づきにつながる点）を1文ずつ挙げる。

出力スキーマ:
{
  "score": 0,
  "score_diff_points": [""]
}`;

function assignResponseIds(
  pattern: GeneratedPattern,
  prefix: string
): { responses: ResponseCandidate[] } {
  return {
    responses: pattern.responses.map((r, i) => ({
      id: `${prefix}-${i + 1}`,
      ...r,
    })),
  };
}

export async function processRoadmap(roadmapId: string): Promise<void> {
  try {
    const { data: roadmap } = await supabaseAdmin
      .from("roadmaps")
      .select("id, user_id, episode_id")
      .eq("id", roadmapId)
      .single();

    if (!roadmap) throw new Error("Roadmap not found");

    const { data: episodeResult } = await supabaseAdmin
      .from("episode_results")
      .select("analysis")
      .eq("episode_id", roadmap.episode_id)
      .single();

    if (!episodeResult?.analysis) throw new Error("Episode analysis not found");

    const { data: episode } = await supabaseAdmin
      .from("episodes")
      .select("situation, source_type")
      .eq("id", roadmap.episode_id)
      .single();

    const { data: profile } = await supabaseAdmin
      .from("user_profiles")
      .select("strengths, challenges, preferences")
      .eq("user_id", roadmap.user_id)
      .single();

    const userProfile = profile ?? DEFAULT_USER_PROFILE;
    const analysis = episodeResult.analysis;

    const { data: hardFeedback } = await supabaseAdmin
      .from("response_feedback")
      .select("response_text, note")
      .eq("user_id", roadmap.user_id)
      .eq("reaction", "hard")
      .order("created_at", { ascending: false })
      .limit(10);

    const hardFeedbackSection =
      hardFeedback && hardFeedback.length > 0
        ? `\n\n【過去に難しいと感じた回答】\n${hardFeedback
            .map(
              (f) =>
                `・「${f.response_text}」${f.note ? `（理由: ${f.note}）` : ""}`
            )
            .join("\n")}`
        : "";

    const transcriptSection =
      episode?.source_type === "transcript" && episode.situation
        ? `\n\n【会話のトランスクリプト原文】\n${episode.situation}`
        : "";

    const generationUserPrompt = `【相手とのやりとり（誰と）】
${analysis.whom?.content ?? ""}

【何が起きたか】
${analysis.what?.content ?? ""}

【結果】
${analysis.result?.content ?? ""}${transcriptSection}

【コミュニケーション設定】
得意なこと:
${userProfile.strengths.map((s: string) => `・${s}`).join("\n")}
苦手なこと:
${userProfile.challenges.map((c: string) => `・${c}`).join("\n")}
回答生成の方針:
${userProfile.preferences.map((p: string) => `・${p}`).join("\n")}${hardFeedbackSection}`;

    const model = getFlashModel();
    const generationResponse = await generateWithRetry(() =>
      model.generateContent([
        { text: GENERATION_SYSTEM_PROMPT },
        { text: generationUserPrompt },
      ])
    );

    const generated: GenerationResult = JSON.parse(
      extractJson(generationResponse.response.text())
    );

    const patternA = assignResponseIds(generated.pattern_a, "a");
    const patternC = assignResponseIds(generated.pattern_c, "c");

    const scoringUserPrompt = `【実際にユーザーが返した発言】
${generated.my_actual_response}

【一般的な最適解】
${patternA.responses.map((r) => `・${r.text}`).join("\n")}

【設定を反映した回答例】
${patternC.responses.map((r) => `・${r.text}`).join("\n")}`;

    const scoringResponse = await generateWithRetry(() =>
      model.generateContent([
        { text: SCORING_SYSTEM_PROMPT },
        { text: scoringUserPrompt },
      ])
    );

    const scoring: ScoringResult = JSON.parse(
      extractJson(scoringResponse.response.text())
    );

    await supabaseAdmin.from("roadmap_results").insert({
      roadmap_id: roadmapId,
      triggering_question: generated.triggering_question,
      my_actual_response: generated.my_actual_response,
      intent_analysis: generated.intent_analysis,
      intent_evidence: generated.intent_evidence,
      future_check: generated.future_check,
      pattern_a: patternA,
      pattern_c: patternC,
      score: scoring.score,
      score_diff_points: scoring.score_diff_points,
      summary: generated.summary,
      processed_by: "gemini",
    });

    await supabaseAdmin
      .from("roadmaps")
      .update({ status: "done", updated_at: new Date().toISOString() })
      .eq("id", roadmapId);
  } catch (err) {
    console.error("[roadmap-processor] error:", err);
    await supabaseAdmin
      .from("roadmaps")
      .update({ status: "error", updated_at: new Date().toISOString() })
      .eq("id", roadmapId);
  }
}
