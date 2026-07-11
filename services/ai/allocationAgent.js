import { genAI, hasGeminiKey } from './geminiClient.js';

/**
 * Allocation Agent
 * Uses Gemini API to decide the best NGO match and explain selection reason.
 * Returns { success: true, data: { selectedNgo, confidence, reason, priorityScore, estimatedPickupTime, bestMatch, rankings } }
 */
export async function allocateBestReceiver(foodDetails, rankedNgos) {
  console.log("\n===============================");
  console.log("ALLOCATION AGENT STARTED");
  console.log("===============================\n");

  try {
    if (!rankedNgos || rankedNgos.length === 0) {
      return {
        success: true,
        data: null
      };
    }

    const bestNgoCandidate = rankedNgos[0];

    if (hasGeminiKey) {
      try {
       // const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `
          You are ResQMeal's AI Allocation Agent.
          Select the most suitable NGO from the ranked list below for this food donation.
          
          Food Donation Details:
          - Name: ${foodDetails.foodName}
          - Quantity: ${foodDetails.quantity}
          - Servings: ${foodDetails.servings}
          - Expiry Time: ${foodDetails.expiryTime}
          
          Ranked NGOs:
          ${JSON.stringify(rankedNgos, null, 2)}
          
          Analyze the best fit (considering distance, capacity, required meals, and urgency score).
          Output ONLY a raw JSON object matching this structure (no markdown wrapper, no extra text):
          {
            "selectedNgo": {
              "_id": "id of selected NGO",
              "ngoName": "name of selected NGO",
              "distance": distance,
              "capacity": capacity
            },
            "confidence": number from 0 to 100,
            "reason": "explanation of selection",
            "estimatedPickupTime": "pickup estimate, e.g. 30 minutes",
            "priorityScore": number from 1 to 10
          }
        `;

       // const result = await model.generateContent(prompt);
        //let text = result.response.text().trim();
        const result = await genAI.models.generateContent({
  model: "gemini-2.5-flash-lite",
  contents: prompt,
});

let text = result.text.trim();
        if (text.startsWith('```')) {
          text = text.replace(/^```(json)?/, '').replace(/```$/, '').trim();
        }

        const data = JSON.parse(text);
        const selectedNgoObj = data.selectedNgo || {
          _id: bestNgoCandidate._id,
          ngoName: bestNgoCandidate.ngoName,
          distance: bestNgoCandidate.distance,
          capacity: bestNgoCandidate.capacity
        };
        const confidenceVal = Number(data.confidence) || 85;
        const reasonText = data.reason || `Optimal match based on distance of ${bestNgoCandidate.distance} km and urgency.`;
        const priorityScoreVal = Number(data.priorityScore) || 8;
        const pickupEstimate = data.estimatedPickupTime || '30 minutes';

        const finalData = {
          selectedNgo: selectedNgoObj,
          confidence: confidenceVal,
          reason: reasonText,
          priorityScore: priorityScoreVal,
          estimatedPickupTime: pickupEstimate,
          
          // Compatibility fields for legacy routes & UI
          bestMatch: {
            _id: selectedNgoObj._id,
            ngoName: selectedNgoObj.ngoName,
            distance: selectedNgoObj.distance,
            capacity: selectedNgoObj.capacity,
            allocationBrief: reasonText,
            allocationScore: confidenceVal
          },
          rankings: rankedNgos.map((ngo, idx) => ({
            ...ngo,
            allocationScore: ngo._id?.toString() === selectedNgoObj._id?.toString() 
              ? confidenceVal 
              : Math.max(10, Number((confidenceVal - (idx + 1) * 15).toFixed(1)))
          }))
        };

        console.log(`✅ Allocation Agent completed: Selected ${selectedNgoObj.ngoName}`);

        return {
          success: true,
          data: finalData
        };
      } catch (err) {
        console.warn('Gemini failed for allocation agent, falling back to mock:', err);
      }
    }

    // Mock fallback
    const mockAllocation = generateMockAllocation(foodDetails, rankedNgos);
    return {
      success: true,
      data: mockAllocation
    };

  } catch (error) {
    console.error('❌ Allocation Agent Exception:', error);
    return {
      success: false,
      message: error.message || 'Allocation routing failed.'
    };
  }
}

function generateMockAllocation(foodDetails, rankedNgos) {
  const bestNgo = rankedNgos[0];
  
  let priority = 5;
  const expiryStr = String(foodDetails.expiryTime).toLowerCase();
  if (expiryStr.includes('2') || expiryStr.includes('3') || expiryStr.includes('4') || expiryStr.includes('immediate')) {
    priority = 9;
  } else if (expiryStr.includes('6') || expiryStr.includes('8') || expiryStr.includes('10')) {
    priority = 7;
  }

  const pickupEstimate = bestNgo.distance < 2 ? '20 minutes' : bestNgo.distance < 5 ? '35 minutes' : '50 minutes';
  const confidenceVal = 92;
  const reasonText = `Optimal match selected. ${bestNgo.ngoName} is located just ${bestNgo.distance} km away and has a capacity of ${bestNgo.capacity} which corresponds nicely to the ${foodDetails.servings} servings of ${foodDetails.foodName} provided. Their urgency score of ${bestNgo.urgencyScore || 7}/10 warrants high priority allocation.`;

  const selectedNgoObj = {
    _id: bestNgo._id,
    ngoName: bestNgo.ngoName,
    distance: bestNgo.distance,
    capacity: bestNgo.capacity
  };

  return {
    selectedNgo: selectedNgoObj,
    confidence: confidenceVal,
    reason: reasonText,
    priorityScore: priority,
    estimatedPickupTime: pickupEstimate,
    
    // Compatibility fields
    bestMatch: {
      _id: bestNgo._id,
      ngoName: bestNgo.ngoName,
      distance: bestNgo.distance,
      capacity: bestNgo.capacity,
      allocationBrief: reasonText,
      allocationScore: confidenceVal
    },
    rankings: rankedNgos.map((ngo, idx) => ({
      ...ngo,
      allocationScore: idx === 0 ? confidenceVal : Math.max(10, Number((confidenceVal - (idx + 1) * 15).toFixed(1)))
    }))
  };
}
