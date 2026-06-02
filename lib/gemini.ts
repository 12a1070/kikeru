import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;

export function getGeminiClient() {
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenerativeAI(apiKey);
}

export function getFlashModel() {
  return getGeminiClient().getGenerativeModel({ model: "gemini-1.5-flash" });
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
