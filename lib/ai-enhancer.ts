import { getFlashModel, extractJson } from "./gemini";

const ENHANCE_PROMPT = `あなたは会議の理解を支援するAIアシスタントです。
トランスクリプトと「詳しく知りたいメモ」を読み、そのメモ1件についてより詳しい解説をJSONのみで返してください。
説明文・コードブロック記号は不要です。

【出力ルール】
- explanationは「・」始まりの箇条書き5行以内を1つの文字列で返す。JSON配列は禁止。長い文章は禁止。
- contextは該当箇所を1〜2文で引用するだけ。長くしない。

出力スキーマ: {"explanation": "・要点1\n・要点2\n・要点3", "context": "会議中の該当箇所"}`;

export async function enhanceMemo(
  transcript: string,
  targetMemo: string
): Promise<{ explanation: string; context: string }> {
  const lines = transcript.split("\n");
  const targetIndex = lines.findIndex((l) => l.includes(targetMemo));
  const start = Math.max(0, targetIndex - 50);
  const end = Math.min(lines.length, targetIndex + 50);
  const excerpt = targetIndex >= 0 ? lines.slice(start, end).join("\n") : transcript;

  const userPrompt = `【トランスクリプト（該当箇所周辺）】\n${excerpt}\n【詳しく知りたいメモ】\n${targetMemo}`;

  const model = getFlashModel();
  const result = await model.generateContent([
    { text: ENHANCE_PROMPT },
    { text: userPrompt },
  ]);

  return JSON.parse(extractJson(result.response.text()));
}
