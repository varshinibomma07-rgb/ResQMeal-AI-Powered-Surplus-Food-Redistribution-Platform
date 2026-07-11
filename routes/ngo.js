import express from 'express';
import FoodDonationModel from '../models/FoodDonation.js';
import NGOModel from '../models/NGO.js';
import DeliveryModel from '../models/Delivery.js';
import UserModel from '../models/User.js';
import { discoverNeeds, calculateDistance } from '../services/ai/needDiscoveryAgent.js';
import { allocateBestReceiver } from '../services/ai/allocationAgent.js';
import { getRoute, assignDeliveryRider } from '../services/ai/routingAgent.js';
import { generateNgoNotification, generateDeliveryInstructions } from '../services/ai/communicationAgent.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// GET /api/ngo/nearby
// Find available food donations and calculate proximity matches/reasons
router.get('/nearby', authMiddleware, async (req, res) => {
  try {
    // Get the current user details (specifically location)
    const user = await UserModel.findById(req.user.id);
    if (!user || !user.location) {
      return res.status(400).json({ message: 'User location profile is missing' });
    }

    const availableDonations = await FoodDonationModel.find({ status: { $in: ['PENDING', 'pending'] } });

    const enrichedDonations = await Promise.all(
      availableDonations.map(async (donation) => {
        const distance = calculateDistance(
          donation.location.latitude,
          donation.location.longitude,
          user.location.latitude,
          user.location.longitude
        );

        // Find matches and select the best candidate
        // Here we simulate the need discovery for this specific donation
        const discoveryResult = await discoverNeeds(donation.location, donation.quantity, donation.foodType, donation.servings || 10);
        const matchedNgos = discoveryResult.success ? (discoveryResult.data || []) : [];
        
        // Find best match and rankings
        let allocationDetails = null;
        let rankings = [];
        let priorityScore = 8;
        let freshness = donation.analysis?.freshness || 'Good';

        if (matchedNgos.length > 0) {
          const allocationResult = await allocateBestReceiver(donation, matchedNgos);
          if (allocationResult.success && allocationResult.data) {
            allocationDetails = allocationResult.data.bestMatch || null;
            rankings = allocationResult.data.rankings || [];
            priorityScore = allocationResult.data.priorityScore || 8;
          }
        }

        return {
          _id: donation._id,
          foodImage: donation.foodImage,
          foodName: donation.foodName,
          foodType: donation.foodType,
          quantity: donation.quantity,
          servings: donation.servings,
          pickupLocation: donation.location,
          expiryTime: donation.expiryTime,
          distance,
          freshness,
          priorityScore,
          allocationDetails,
          rankings
        };
      })
    );

    // Sort by nearest to this NGO
    enrichedDonations.sort((a, b) => a.distance - b.distance);

    res.status(200).json(enrichedDonations);
  } catch (error) {
    console.error('NGO nearby matching error:', error);
    res.status(500).json({ message: 'Failed to find nearby food donations' });
  }
});

// POST /api/ngo/accept
// Accept donation, transition status, and assign/dispatch a delivery log
router.post('/accept', authMiddleware, async (req, res) => {
  const { donationId } = req.body;

  if (!donationId) {
    return res.status(400).json({ message: 'Donation ID is required' });
  }

  try {
    const donation = await FoodDonationModel.findById(donationId);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    const currentStatus = String(donation.status).toUpperCase();
    if (currentStatus !== 'PENDING') {
      return res.status(400).json({ message: 'Donation is already claimed or expired' });
    }

    // Get NGO details
    const ngoUser = await UserModel.findById(req.user.id);
    if (!ngoUser) {
      return res.status(404).json({ message: 'NGO User not found' });
    }

    // Get Donor User to extract restaurant name
    const donorUser = await UserModel.findById(donation.donorId);
    const donorName = donorUser ? (donorUser.name || donorUser.username) : "Anonymous Donor";

    // 1. Assign dummy MVP Delivery Agent
    const dummyAgent = {
      name: "Agent Kumar",
      phone: "9876543210",
      status: "Assigned",
      eta: "25 minutes",
      currentLocation: "Hyderabad",
      location: { lat: 17.385, lng: 78.486 }
    };

    donation.deliveryAgent = dummyAgent;

    // 2. Update donation status to ACCEPTED
    donation.status = 'ACCEPTED';
    donation.acceptedNgo = ngoUser.name || 'Hope NGO';
    donation.acceptedTime = new Date();
    donation.acceptedBy = ngoUser._id;

    // 3. Generate AI Delivery Summary using Gemini
    let aiSummary = `Delivery has been assigned successfully. Estimated arrival in ${dummyAgent.eta}.`;
    
    try {
      const { genAI } = await import('../services/ai/geminiClient.js');
      if (genAI) {
        const prompt = `The food donation from ${donorName} has been assigned to delivery agent ${dummyAgent.name}. Generate a short professional delivery update in under 40 words.`;
        const result = await genAI.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });
        const text = result.text();
        if (text && text.trim().length > 0) {
          aiSummary = text.trim();
        }
      }
    } catch (aiError) {
      console.error('Gemini AI summary generation failed (using fallback):', aiError.message);
    }

    donation.deliverySummary = aiSummary;

    // Save the donation with the new fields
    await donation.save();

    res.status(200).json({
      message: 'Donation accepted and delivery partner assigned successfully',
      donation
    });
  } catch (error) {
    console.error('Accept donation error:', error);
    res.status(500).json({ message: 'Server error while accepting donation' });
  }
});

export default router;
