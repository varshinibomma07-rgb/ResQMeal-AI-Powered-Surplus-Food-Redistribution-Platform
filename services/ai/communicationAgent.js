import { genAI, hasGeminiKey } from './geminiClient.js';

/**
 * Communication Agent
 * Uses Gemini API to generate customized messages for Donor, NGO, and Delivery Partner.
 * Returns { success: true, data: { donorMessage, ngoMessage, deliveryMessage } }
 */
export async function generateAllMessages(allocationResult, foodDetails, donorName, driverName = 'Dave Delivery') {
  console.log("\n===============================");
  console.log("COMMUNICATION AGENT STARTED");
  console.log("===============================\n");

  try {
    const ngoName = allocationResult.selectedNgo?.ngoName || 'Local Shelter';
    const distance = allocationResult.selectedNgo?.distance || 2.5;

    if (hasGeminiKey) {
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `
          You are a Communication Agent for a surplus food redistribution platform.
          Given the following allocation result and food details, generate three tailored notifications:
          
          1. A message for the Donor thanking them and confirming allocation.
          2. A message for the NGO notifying them of a matched food donation.
          3. A message for the Delivery Partner detailing the pickup/drop-off task.
          
          Details:
          - Donor Name: ${donorName}
          - Food Name: ${foodDetails.foodName}
          - Quantity: ${foodDetails.quantity}
          - Servings: ${foodDetails.servings}
          - Target NGO Name: ${ngoName}
          - Distance to NGO: ${distance} km
          - Driver/Delivery Partner: ${driverName}
          - Estimated Pickup: ${allocationResult.estimatedPickupTime || '30 minutes'}
          
          Output ONLY a raw JSON object matching this structure (no markdown wrapper, no extra text):
          {
            "donorMessage": "string notification for donor",
            "ngoMessage": "string notification for NGO",
            "deliveryMessage": "string task details for delivery partner"
          }
        `;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        
        if (text.startsWith('```')) {
          text = text.replace(/^```(json)?/, '').replace(/```$/, '').trim();
        }

        const data = JSON.parse(text);
        
        console.log(`✅ Communication Agent completed.`);

        return {
          success: true,
          data: {
            donorMessage: data.donorMessage || `Thank you, ${donorName}! Your donation has been matched.`,
            ngoMessage: data.ngoMessage || `Hi ${ngoName}, a donation is matched.`,
            deliveryMessage: data.deliveryMessage || `Delivery details: deliver to ${ngoName}.`
          }
        };
      } catch (err) {
        console.warn('Gemini failed for communication agent, using fallback:', err);
      }
    }

    const mockMessages = generateMockMessages(ngoName, foodDetails, donorName, driverName, distance);
    return {
      success: true,
      data: mockMessages
    };

  } catch (error) {
    console.error('❌ Communication Agent Exception:', error);
    return {
      success: false,
      message: error.message || 'Failed to generate communications.'
    };
  }
}

function generateMockMessages(ngoName, foodDetails, donorName, driverName, distance) {
  return {
    donorMessage: `Thank you, ${donorName}! Your donation of ${foodDetails.foodName} (serves ${foodDetails.servings}) has been matched with ${ngoName} (located ${distance} m away). A delivery rider is being dispatched.`,
    ngoMessage: `Hi ${ngoName}, a fresh donation of ${foodDetails.foodName} (${foodDetails.quantity}) from ${donorName} is available nearby (${distance} m away). Delivery rider ${driverName} will drop it off shortly.`,
    deliveryMessage: `Task assigned to ${driverName}: Pickup ${foodDetails.quantity} of ${foodDetails.foodName} from donor ${donorName} and deliver to ${ngoName} (${distance} m route).`
  };
}

// Keep legacy exports to prevent breaking other endpoints/controllers
export async function generateDonorConfirmation(donorName, foodName, servings) {
  return `Thank you, ${donorName}! Your donation of ${foodName} (serves ${servings}) has been successfully logged. We are pairing it with a local NGO right now.`;
}

export async function generateNgoNotification(ngoName, foodName, quantity, distance) {
  return `Alert: ${ngoName}, a fresh donation of ${foodName} (${quantity}) is available just ${distance} away. Tap to accept this delivery.`;
}

export async function generateDeliveryInstructions(driverName, foodName, pickupAddr, dropAddr) {
  return `Instructions for ${driverName}:\n1. Retrieve the food container (${foodName}) from the donor pickup point.\n2. Keep food horizontal and verify storage safety.\n3. Transport directly to the NGO/Community drop-off location.`;
}
