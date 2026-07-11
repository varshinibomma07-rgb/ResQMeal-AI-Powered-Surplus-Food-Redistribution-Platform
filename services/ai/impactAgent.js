import { genAI, hasGeminiKey } from './geminiClient.js';

/**
 * Impact Agent
 * Calculates environmental and social impact metrics for a donation, providing an AI-generated summary.
 */
export async function calculateImpactMetrics(donation) {
  try {
    console.log('🌱 Impact Agent: Calculating environmental impact...');
    
    const servings = donation.servings || 10;
    
    // Parse quantity to estimate weight in kg
    let foodWeightKg = 3; // default fallback weight
    const qtyStr = String(donation.quantity).toLowerCase();
    const qtyMatch = qtyStr.match(/(\d+)\s*(kg|kilogram|l|litre)/i);
    if (qtyMatch) {
      foodWeightKg = Number(qtyMatch[1]);
    } else {
      // Estimate weight: roughly 0.3 kg per serving
      foodWeightKg = Number((servings * 0.3).toFixed(1));
    }

    // Mathematical approximations for offset fallback
    // 1 kg of food waste prevented offsets approx 2.5 kg of CO2 equivalent emissions
    const calculatedCo2Saved = Number((foodWeightKg * 2.5).toFixed(1));

    if (hasGeminiKey) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `
          You are an environmental and social Impact Agent for ResQMeal.
          Analyze this food donation and calculate its positive environmental impact details.
          
          Food Details:
          - Name: ${donation.foodName}
          - Quantity: ${donation.quantity}
          - Estimated Weight: ${foodWeightKg} kg
          - Servings: ${servings}
          
          Determine:
          1. Number of Meals Saved (integer)
          2. Number of People Fed (integer)
          3. Food Waste Prevented in Kilograms (number)
          4. CO2 Emissions Saved in Kilograms (number, 1 kg food waste ~ 2.5 kg CO2)
          5. A warm, inspiring 2-sentence summary explaining this donation's social and climate footprint.
          
          Output ONLY a raw JSON object matching this structure (no markdown wrapper, no extra text):
          {
            "mealsSaved": number,
            "peopleFed": number,
            "co2Saved": number,
            "foodWastePrevented": number,
            "summary": "string AI summary"
          }
        `;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        
        if (text.startsWith('```')) {
          text = text.replace(/^```(json)?/, '').replace(/```$/, '').trim();
        }

        const data = JSON.parse(text);
        return {
          success: true,
          data: {
            mealsSaved: Number(data.mealsSaved) || servings,
            peopleFed: Number(data.peopleFed) || servings,
            co2Saved: Number(data.co2Saved) || calculatedCo2Saved,
            foodWastePrevented: Number(data.foodWastePrevented) || foodWeightKg,
            summary: data.summary || `Diverted ${foodWeightKg} kg of potential waste, feeding ${servings} people.`
          }
        };
      } catch (geminiErr) {
        console.error('Gemini call failed in Impact Agent, falling back to calculation:', geminiErr);
      }
    }

    // Default calculations if no key or API error
    const summary = `Redistributing this ${donation.foodName} prevents ${foodWeightKg} kg of organic waste from entering landfills, reducing carbon footprint by ${calculatedCo2Saved} kg of CO2 equivalent while successfully providing nutritious meals for up to ${servings} people.`;

    return {
      success: true,
      data: {
        mealsSaved: servings,
        peopleFed: servings,
        co2Saved: calculatedCo2Saved,
        foodWastePrevented: foodWeightKg,
        summary
      }
    };

  } catch (error) {
    console.error('❌ Impact Agent Error:', error);
    return {
      success: false,
      message: error.message || 'Impact metrics calculation failed.'
    };
  }
}

// Keep legacy export to avoid breaking existing import references if any
export async function generateImpactSummary(stats) {
  const { totalMealsSaved, peopleServed, co2Offset } = stats;
  return `ResQMeal has successfully diverted ${totalMealsSaved} meals from landfills, feeding ${peopleServed} people and preventing ${co2Offset} kg of greenhouse gas (CO2) emissions.`;
}
