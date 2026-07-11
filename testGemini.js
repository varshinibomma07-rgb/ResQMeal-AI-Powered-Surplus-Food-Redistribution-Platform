import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

console.log("Starting test...");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

try {
  console.log("Sending request...");

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: "Say Hello",
  });

  console.log("Request completed.");
  console.log(response);

} catch (err) {
  console.log("ERROR OCCURRED:");
  console.dir(err, { depth: null });
}node