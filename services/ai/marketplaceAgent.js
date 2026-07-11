import { genAI, hasGeminiKey } from './geminiClient.js';

/**
 * Marketplace Agent
 * Uses Gemini API to generate marketplace listing details for unclaimed donations.
 * Returns { success: true, data: { suggestedPrice, expiryWarning, description, targetAudience, priorityBadge } }
 */
export async function processToMarketplace(donation) {
  console.log("\n===============================");
  console.log("MARKETPLACE AGENT STARTED");
  console.log("===============================\n");

  try {
    const foodName = donation.foodName || 'Surplus Meal';
    const servings = donation.servings || 10;
    const expiryTime = donation.expiryTime || '4 hours';

    if (hasGeminiKey) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `
          You are a Marketplace Agent for a surplus food redistribution platform.
          This donation has not been claimed by any NGO and needs to be listed as a discounted Special Meal in the community marketplace.
          
          Details:
          - Food Name: ${foodName}
          - Quantity: ${donation.quantity}
          - Servings: ${servings}
          - Expiry Estimate: ${expiryTime}
          - Category: ${donation.foodType || 'Veg'}
          
          Generate the following listing details:
          1. Suggested discounted selling price (in local currency unit, e.g., standard price is usually 100-200. Suggest a nominal discount price like 40-70).
          2. A clear expiry warning to customers (e.g. "Consume within 3 hours").
          3. A short, mouth-watering marketplace description promoting this surplus meal.
          4. Target audience (e.g., "Students", "Budget-conscious families", "Night shift workers").
          5. A priority badge indicating urgency level (e.g., "Flash Deal", "High Urgency", "Standard Offer").
          
          Output ONLY a raw JSON object matching this structure (no markdown wrapper, no extra text):
          {
            "suggestedPrice": number,
            "expiryWarning": "string warning",
            "description": "string description",
            "targetAudience": "string audience description",
            "priorityBadge": "string badge label"
          }
        `;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        
        if (text.startsWith('```')) {
          text = text.replace(/^```(json)?/, '').replace(/```$/, '').trim();
        }

        const data = JSON.parse(text);
        
        console.log(`✅ Marketplace Agent completed.`);

        return {
          success: true,
          data: {
            suggestedPrice: Number(data.suggestedPrice) || 49,
            expiryWarning: data.expiryWarning || `Consume within ${expiryTime}`,
            description: data.description || `Freshly prepared delicious ${foodName}. Fully packaged and ready for pickup.`,
            targetAudience: data.targetAudience || 'Students & local residents looking for budget-friendly meals.',
            priorityBadge: data.priorityBadge || 'Flash Deal'
          }
        };
      } catch (err) {
        console.warn('Gemini failed for marketplace agent, using fallback:', err);
      }
    }

    const mockListing = generateMockListing(foodName, servings, expiryTime);
    return {
      success: true,
      data: mockListing
    };

  } catch (error) {
    console.error('❌ Marketplace Agent Exception:', error);
    return {
      success: false,
      message: error.message || 'Failed to process marketplace listing details.'
    };
  }
}

function generateMockListing(foodName, servings, expiryTime) {
  let price = 49;
  let priority = 'Standard Offer';
  
  if (String(expiryTime).toLowerCase().includes('2') || String(expiryTime).toLowerCase().includes('3')) {
    price = 29;
    priority = 'Flash Deal';
  } else if (String(expiryTime).toLowerCase().includes('12') || String(expiryTime).toLowerCase().includes('18')) {
    price = 69;
    priority = 'Fresh Listing';
  }

  return {
    suggestedPrice: price,
    expiryWarning: `Consume within ${expiryTime}. Safe handling observed during preparation.`,
    description: `Healthy and appetizing ${foodName} prepared today. Perfect portion size serving up to ${servings} people. Grab this deal before it expires!`,
    targetAudience: 'Budget-conscious students, local community workers, and families.',
    priorityBadge: priority
  };
}
