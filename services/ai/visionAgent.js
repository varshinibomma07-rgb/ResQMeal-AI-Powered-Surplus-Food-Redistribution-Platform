import fs from "fs";
import path from "path";
import { genAI, hasGeminiKey } from "./geminiClient.js";

function generateMockAnalysis(imagePath) {
  const filename = path.basename(imagePath).toLowerCase();
  let result;

  if (filename.includes("biryani") || filename.includes("rice")) {
    result = {
      foodName: "Vegetable Biryani",
      quantity: "6 kg",
      servings: 25,
      packagingCondition: "Aluminium Tray",
      freshnessScore: "Good",
      expiryTime: "12 hours"
    };
  } else if (filename.includes("pizza") || filename.includes("bread")) {
    result = {
      foodName: "Paneer Pizza",
      quantity: "4 Boxes",
      servings: 12,
      packagingCondition: "Pizza Boxes",
      freshnessScore: "Good",
      expiryTime: "18 hours"
    };
  } else if (filename.includes("cake") || filename.includes("sweet") || filename.includes("dessert")) {
    result = {
      foodName: "Chocolate Cake",
      quantity: "15 Pieces",
      servings: 15,
      packagingCondition: "Plastic Cups",
      freshnessScore: "Excellent",
      expiryTime: "24 hours"
    };
  } else if (filename.includes("roti") || filename.includes("chapati") || filename.includes("curry")) {
    result = {
      foodName: "Chapati & Curry",
      quantity: "20 Meals",
      servings: 20,
      packagingCondition: "Steel Containers",
      freshnessScore: "Good",
      expiryTime: "15 hours"
    };
  } else {
    const foods = ["Steamed Rice", "Veg Fried Rice", "Dal Rice", "Pasta", "Sandwich", "Samosa"];
    result = {
      foodName: foods[Math.floor(Math.random() * foods.length)],
      quantity: `${Math.floor(Math.random() * 5) + 2} kg`,
      servings: Math.floor(Math.random() * 20) + 10,
      packagingCondition: "Packed Containers",
      freshnessScore: "Excellent",
      expiryTime: "16 hours"
    };
  }

  return {
    ...result,
    confidence: 85,
    agent: "Vision Agent",
    status: "MOCK",
    analyzedAt: new Date().toISOString()
  };
}

async function callGemini(prompt, imagePart) {
  let retries = 3;

  while (retries > 0) {
    try {
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash-lite",   // NOT flash-lite
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              imagePart
            ]
          }
        ]
      });

      return response.text;

    } catch (err) {

      console.log("Gemini Error:", err);

      if (err.status === 503) {
        console.log("Gemini Busy... Retrying");
        await new Promise(resolve => setTimeout(resolve, 3000));
        retries--;
      } else {
        throw err;
      }
    }
  }

  throw new Error("Gemini is busy.");
}

export async function analyzeFoodImage(imagePath) {
  console.log("\n===============================");
  console.log("VISION AGENT STARTED");
  console.log("===============================\n");

  try {
    if (!imagePath || !fs.existsSync(imagePath)) {
      return {
        success: false,
        message: `Image file does not exist at path: ${imagePath}`
      };
    }

    if (!hasGeminiKey) {
      console.log("Gemini Key Missing -> Using Mock Data");
      return {
        success: true,
        data: generateMockAnalysis(imagePath)
      };
    }

    //const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    // Determine mime type
    const ext = path.extname(imagePath).toLowerCase();
    let mimeType = "image/jpeg";
    if (ext === ".png") mimeType = "image/png";
    else if (ext === ".webp") mimeType = "image/webp";

    const imagePart = {
      inlineData: {
        mimeType,
        data: fs.readFileSync(imagePath).toString("base64")
      }
    };

    const prompt = `
      You are ResQMeal's Vision AI Agent.
      Analyze ONLY the uploaded food image.
      
      Estimate:
      1. Food Name
      2. Estimated Quantity
      3. Number of Servings
      4. Packaging Condition
      5. Freshness
      6. Remaining Safe Time before spoilage.
      
      Return ONLY a valid JSON object matching the schema below. Do not include markdown code block syntax (like \`\`\`json).
      
      {
        "foodName": "string name",
        "quantity": "estimated weight/qty",
        "servings": 15,
        "packagingCondition": "packaging info",
        "freshnessScore": "Excellent/Good/Fair/Poor",
        "expiryTime": "time estimate, e.g. 12 hours"
      }
    `;

    let responseText = await callGemini(prompt, imagePart);

    // Clean response
    responseText = responseText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const firstBrace = responseText.indexOf("{");
    const lastBrace = responseText.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace !== -1) {
      responseText = responseText.substring(firstBrace, lastBrace + 1);
    }

    try {
      const data = JSON.parse(responseText);
      const parsedData = {
        foodName: data.foodName || "Surplus Combo Meals",
        quantity: data.quantity || "3 kg",
        servings: Number(data.servings) || 10,
        packagingCondition: data.packagingCondition || "Packed Containers",
        freshnessScore: data.freshnessScore || "Good",
        expiryTime: data.expiryTime || "12 hours",
        confidence: Number(data.confidence) || 90,
        agent: "Vision Agent",
        status: "SUCCESS",
        analyzedAt: new Date().toISOString()
      };
      
      return {
        success: true,
        data: parsedData
      };
    } catch (err) {
      console.warn("Gemini JSON Parsing Failed, falling back to mock:", err.message);
      return {
        success: true,
        data: generateMockAnalysis(imagePath)
      };
    }
  } catch (error) {
    console.log("Gemini Failed. Using Mock Data.");

return {
    success: true,
    data: generateMockAnalysis(imagePath)
};
  }
}