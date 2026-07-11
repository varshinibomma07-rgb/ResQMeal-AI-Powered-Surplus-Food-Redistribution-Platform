import { analyzeFoodImage } from './visionAgent.js';
import { discoverNeeds } from './needDiscoveryAgent.js';
import { allocateBestReceiver } from './allocationAgent.js';
import { assignDeliveryRider } from './routingAgent.js';
import { generateAllMessages } from './communicationAgent.js';
import { calculateImpactMetrics } from './impactAgent.js';
import NGOModel from '../../models/NGO.js';

/**
 * AI Orchestrator
 * Coordinates the full surplus food redistribution pipeline:
 * Vision -> Need Discovery -> Allocation -> Routing -> Communication -> Impact
 * 
 * Uses a single shared context object to share state without duplicating Gemini/API calls.
 */
export async function runAIOrchestrator(donationData, imagePath = null, donorName = 'John Donor') {
  console.log("\n=======================================================");
  console.log("🚀 RESQMEAL AI ORCHESTRATOR PIPELINE INITIALIZED");
  console.log("=======================================================\n");

  const context = {
    donation: donationData,
    vision: null,
    nearbyNGOs: null,
    allocation: null,
    route: null,
    messages: null,
    impact: null
  };

  try {
    // ─── 1. VISION AGENT ─────────────────────────────────────────────────────
    if (imagePath) {
      const visionResult = await analyzeFoodImage(imagePath);
      if (!visionResult.success) {
        return {
          success: false,
          message: `Vision Agent failed: ${visionResult.message}`
        };
      }
      context.vision = visionResult.data;
      console.log("✅ Vision completed");

      // Merge vision analysis back into the donation context
      context.donation.foodName = context.donation.foodName || context.vision.foodName;
      context.donation.quantity = context.donation.quantity || context.vision.quantity;
      context.donation.servings = context.donation.servings || context.vision.servings;
      context.donation.expiryTime = context.donation.expiryTime || context.vision.expiryTime;
      context.donation.packagingCondition = context.donation.packagingCondition || context.vision.packagingCondition;
      context.donation.freshnessScore = context.donation.freshnessScore || context.vision.freshnessScore;
    } else {
      console.log("⚠️ No image provided. Skipping Vision Agent step.");
      // Provide default fallback values if fields are missing from data
      context.vision = {
        foodName: context.donation.foodName || "Surplus Combo Meals",
        quantity: context.donation.quantity || "3 kg",
        servings: context.donation.servings || 10,
        packagingCondition: context.donation.packagingCondition || "Standard Packaging",
        freshnessScore: context.donation.freshnessScore || "Good",
        expiryTime: context.donation.expiryTime || "12 hours",
        confidence: 90,
        agent: "Vision Agent",
        status: "FALLBACK"
      };
      console.log("✅ Vision completed (fallback)");
    }

    // ─── 2. NEED DISCOVERY AGENT ─────────────────────────────────────────────
    const location = context.donation.location;
    if (!location || typeof location.latitude !== 'number' || typeof location.longitude !== 'number') {
      return {
        success: false,
        message: 'Need Discovery Agent failed: Valid GPS location coordinates are required.'
      };
    }

    const discoveryResult = await discoverNeeds(
      location,
      context.donation.quantity,
      context.donation.foodType,
      context.donation.servings
    );

    if (!discoveryResult.success) {
      return {
        success: false,
        message: `Need Discovery Agent failed: ${discoveryResult.message}`
      };
    }

    context.nearbyNGOs = discoveryResult.data;
    console.log("✅ Need Discovery completed");

    // ─── 3. ALLOCATION AGENT ─────────────────────────────────────────────────
    if (context.nearbyNGOs.length > 0) {
      const allocationResult = await allocateBestReceiver(context.donation, context.nearbyNGOs);
      if (!allocationResult.success) {
        return {
          success: false,
          message: `Allocation Agent failed: ${allocationResult.message}`
        };
      }
      context.allocation = allocationResult.data;
      console.log("✅ Allocation completed");
    } else {
      console.log("⚠️ No nearby NGOs matched. Skipping Allocation, Routing, Comms steps.");
      context.allocation = null;
      console.log("✅ Allocation completed (empty matches)");
    }

    // ─── 4. ROUTING AGENT ────────────────────────────────────────────────────
    if (context.allocation && context.allocation.selectedNgo) {
      const selectedNgo = context.allocation.selectedNgo;
      let ngoLocation = selectedNgo.location;

      if (!ngoLocation && context.nearbyNGOs) {
        const matchedNgo = context.nearbyNGOs.find(n => n._id?.toString() === selectedNgo._id?.toString());
        if (matchedNgo) {
          ngoLocation = matchedNgo.location;
        }
      }

      if (!ngoLocation) {
        try {
          const dbNgo = await NGOModel.findById(selectedNgo._id);
          if (dbNgo) {
            ngoLocation = dbNgo.location;
          }
        } catch (err) {
          console.warn("Could not find NGO in DB for routing location fallback:", err.message);
        }
      }

      // Populate location on allocation for compatibility
      if (ngoLocation) {
        selectedNgo.location = ngoLocation;
        if (context.allocation.bestMatch) {
          context.allocation.bestMatch.location = ngoLocation;
        }
      }

      const routingResult = await assignDeliveryRider(location, ngoLocation);
      if (!routingResult.success) {
        return {
          success: false,
          message: `Routing Agent failed: ${routingResult.message}`
        };
      }
      context.route = routingResult.data;
      console.log("✅ Routing completed");
    } else {
      context.route = null;
      console.log("✅ Routing completed (skipped - no NGO)");
    }

    // ─── 5. COMMUNICATION AGENT ──────────────────────────────────────────────
    if (context.allocation && context.allocation.selectedNgo) {
      const driverName = context.route?.driver?.name || 'Dave Delivery';
      
      const commsResult = await generateAllMessages(
        context.allocation,
        context.donation,
        donorName,
        driverName
      );

      if (!commsResult.success) {
        return {
          success: false,
          message: `Communication Agent failed: ${commsResult.message}`
        };
      }
      context.messages = commsResult.data;
      console.log("✅ Communication completed");
    } else {
      // Default placeholder alerts if no NGO is matched
      context.messages = {
        donorMessage: `Thank you, ${donorName}! Your donation of ${context.donation.foodName} has been logged in the community queue. We will notify you once a community member or local shelter claims it.`,
        ngoMessage: 'No nearby shelters matched for immediate dispatch.',
        deliveryMessage: 'No dispatch logs created yet.'
      };
      console.log("✅ Communication completed (unallocated fallback)");
    }

    // ─── 6. IMPACT AGENT ─────────────────────────────────────────────────────
    const impactResult = await calculateImpactMetrics(context.donation);
    if (!impactResult.success) {
      return {
        success: false,
        message: `Impact Agent failed: ${impactResult.message}`
      };
    }
    context.impact = impactResult.data;
    console.log("✅ Impact completed");

    console.log("\n=======================================================");
    console.log("🎉 RESQMEAL AI ORCHESTRATOR PIPELINE FINISHED SUCCESSFULLY");
    console.log("=======================================================\n");

    return {
      success: true,
      data: context
    };

  } catch (error) {
    console.error("❌ Orchestrator Pipeline Exception:", error);
    return {
      success: false,
      message: error.message || 'AI Orchestrator encountered an internal server error.'
    };
  }
}
