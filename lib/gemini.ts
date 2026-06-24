import { GoogleGenerativeAI, type GenerateContentResult } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

export function getGeminiClient() {
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenerativeAI(apiKey);
}

export function getFlashModel() {
  return getGeminiClient().getGenerativeModel({ model: "gemini-2.5-flash" });
}

export function extractJson(text: string): string {
  const start = text.indexOf("{");
  if (start === -1) throw new Error("No JSON object found in response");
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escape) { escape = false; continue; }
    if (ch === "\\") { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) return text.slice(start, i + 1); }
  }
  throw new Error("Unbalanced JSON braces in response");
}

export async function generateWithTimeout(
  fn: () => Promise<GenerateContentResult>,
  timeoutMs = 60_000
): Promise<GenerateContentResult> {
  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Gemini API timeout")), timeoutMs)
  );
  return Promise.race([fn(), timeout]);
}

export async function generateWithRetry(
  fn: () => Promise<GenerateContentResult>,
  maxRetries = 2
): Promise<GenerateContentResult> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await generateWithTimeout(fn);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = msg.includes("429") || msg.includes("503") || msg.includes("timeout");
      if (isRetryable && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw new Error("unreachable");
}

export const SYSTEM_PROMPT = `あなたは会議の理解を支援するAIアシスタントです。
トランスクリプトとメモを分析し、以下をJSON形式のみで出力してください。
説明文・コードブロック記号は不要です。

【出力ルール】
- question_answersのexplanationは「・」始まりの箇条書き3行以内を1つの文字列で返す。JSON配列は禁止。長い文章は禁止。
- next_actionsのtaskは「なぜ・何を・いつ・どうやって」を含む具体的な1文にする。「継続的に〜する」「模索する」のような曖昧な表現は禁止。達成したかどうか自分で判断できるレベルまで具体化すること。
- topic_flowは会議の話題を時系列で並べる。各トピックに「何の話→どうなったか」を簡潔に書く。トピックが切り替わったポイントを漏らさず記録する。
- reflectionsはユーザー以外の参加者の発言の中から「暗黙の期待・前提・意図が含まれていそうな発言」を3〜5件抽出する。
  - quoteは発言を原文のまま引用（誤字も含めてそのまま）。
  - speakerは発言者名。
  - interpretationは「この発言は〇〇を意図しています。理由は〜だからです。」という形で答えを直接教える。ASD特性として暗黙のルールを知らないことを前提に、明確に説明する。
  - self_checkは「あなたはこの発言をどう受け取りましたか？」のような、自分の受け取り方を振り返る短い問いにする。

出力スキーマ:
{
  "topic_flow": [{"topic": "話題の内容", "result": "結論・結果（未決なら「未決」）"}],
  "question_answers": [{"memo": "", "type": "word|flow", "context": "", "explanation": ""}],
  "reflections": [{"quote": "発言の引用", "speaker": "発言者名", "interpretation": "発言の意図の説明（答えを直接教える）", "self_check": "自分の受け取り方を振り返る問い"}],
  "summary": {"decided": [], "pending": []},
  "next_actions": {"my_tasks": [{"id": "", "task": "", "deadline": "", "completed": false}], "confirm_tasks": [{"id": "", "task": "", "completed": false}]}
}`;
