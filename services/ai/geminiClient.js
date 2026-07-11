import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;

export const hasGeminiKey =
  !!apiKey &&
  apiKey !== "YOUR_GEMINI_API_KEY" &&
  apiKey.trim().length > 10;

export const genAI = hasGeminiKey
  ? new GoogleGenAI({ apiKey })
  : null;