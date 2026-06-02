import { getFlashModel, SYSTEM_PROMPT } from "./gemini";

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

  const enhancePrompt = `${SYSTEM_PROMPT}
上記のメモ1件について、より詳細な解説をJSONで返してください。
出力スキーマ: {"explanation": "", "context": ""}`;

  const model = getFlashModel();
  const result = await model.generateContent([
    { text: enhancePrompt },
    { text: userPrompt },
  ]);

  const text = result.response.text().trim();
  return JSON.parse(text);
}
