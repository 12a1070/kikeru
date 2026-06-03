import { GoogleGenerativeAI } from "@google/generative-ai";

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

export const SYSTEM_PROMPT = `あなたは会議の理解を支援するAIアシスタントです。
トランスクリプトとメモを分析し、以下をJSON形式のみで出力してください。
説明文・コードブロック記号は不要です。
出力スキーマ:
{
  "question_answers": [{"memo": "", "type": "word|flow", "context": "", "explanation": ""}],
  "summary": {"decided": [], "pending": []},
  "next_actions": {"my_tasks": [{"id": "", "task": "", "deadline": "", "completed": false}], "confirm_tasks": [{"id": "", "task": "", "completed": false}]}
}`;
