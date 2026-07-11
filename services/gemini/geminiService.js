
import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in .env");
}

const genAI = new GoogleGenerativeAI(apiKey);

// Use Gemini 1.5 Flash (supports text + vision)
/*const model = genAI.getGenerativeModel({
    model: "gemini-1.5-flash",
});*/
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const response = await ai.models.generateContent({
  model: "gemini-2.5-flash-lite",
  contents: "Your prompt",
});
class GeminiService {

    // -----------------------------
    // TEXT GENERATION
    // -----------------------------
    async generateText(prompt) {
        try {
            const result = await model.generateContent(prompt);
            const response = await result.response;

            return response.text();

        } catch (error) {
            console.error("Gemini Text Error:", error);

            throw new Error("Failed to generate Gemini response.");
        }
    }

    // -----------------------------
    // IMAGE ANALYSIS
    // -----------------------------
    async analyzeImage(imagePath, prompt) {
        try {

            const image = {
                inlineData: {
                    data: fs.readFileSync(imagePath).toString("base64"),
                    mimeType: this.getMimeType(imagePath)
                }
            };

            const result = await model.generateContent([
                prompt,
                image
            ]);

            const response = await result.response;

            return response.text();

        } catch (error) {

            console.error("Gemini Vision Error:", error);

            throw new Error("Image analysis failed.");

        }
    }

    // -----------------------------
    // MIME TYPE
    // -----------------------------
    getMimeType(filePath) {

        const ext = path.extname(filePath).toLowerCase();

        switch (ext) {

            case ".png":
                return "image/png";

            case ".jpg":
            case ".jpeg":
                return "image/jpeg";

            case ".webp":
                return "image/webp";

            default:
                return "image/jpeg";
        }
    }

}

export default new GeminiService();