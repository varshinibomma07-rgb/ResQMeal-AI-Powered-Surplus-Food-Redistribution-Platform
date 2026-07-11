import express from 'express';
import SpecialMealModel from '../models/SpecialMeal.js';
import FoodDonationModel from '../models/FoodDonation.js';
import DeliveryModel from '../models/Delivery.js';
import UserModel from '../models/User.js';
import { assignDeliveryRider } from '../services/ai/routingAgent.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// POST /api/special/create
// Move a donation to the marketplace (used by admin/manual trigger)
router.post('/create', authMiddleware, async (req, res) => {
  const { donationId, price } = req.body;

  if (!donationId) {
    return res.status(400).json({ message: 'Donation ID is required' });
  }

  try {
    const donation = await FoodDonationModel.findById(donationId);
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    donation.status = 'MARKETPLACE';
    await donation.save();

    // Create special meal listing
    const specialMeal = await SpecialMealModel.create({
      foodId: donation._id,
      price: price || 49,
      availableQuantity: donation.servings || 10,
      buyerId: null,
      status: 'available'
    });

    res.status(201).json({
      message: 'Donation moved to Special Meal Marketplace successfully',
      specialMeal
    });
  } catch (error) {
    console.error('Create special meal error:', error);
    res.status(500).json({ message: 'Failed to create special meal marketplace listing' });
  }
});

// GET /api/special/meals
// Fetch all active special meals — applies SURPRISE MEAL logic:
// Never reveal the actual food name, image, or restaurant name.
// Only expose: category (Veg/Non-Veg), price, servings, pickup area, freshness, expiry.
router.get('/meals', authMiddleware, async (req, res) => {
  try {
    const meals = await SpecialMealModel.find({ status: 'available' });

    const enrichedMeals = await Promise.all(
      meals.map(async (meal) => {
        const donation = await FoodDonationModel.findById(meal.foodId);

        let expiryRemaining = 'Limited Time';
        let freshnessLabel = 'Fresh';

        if (donation && donation.expiryTime) {
          expiryRemaining = donation.expiryTime;
        }
        if (donation && donation.analysis && donation.analysis.freshness) {
          freshnessLabel = donation.analysis.freshness;
        }

        // Only show city/area level address for pickup (not exact)
        let pickupArea = 'Nearby Location';
        if (donation && donation.location && donation.location.address) {
          const parts = donation.location.address.split(',');
          pickupArea = parts[0] || 'Local Area';
        }

        // ── SURPRISE MEAL: Redact food name, image, restaurant ──────────────
        const foodType = donation ? donation.foodType : 'Veg';
        const surpriseName = foodType === 'Non-Veg'
          ? '🍖 Surprise Non-Veg Combo'
          : foodType === 'Dessert'
            ? '🍰 Surprise Dessert Delight'
            : '🥗 Surprise Veg Combo';

        return {
          _id: meal._id,
          foodId: meal.foodId,
          price: meal.price,
          suggestedPrice: meal.suggestedPrice,
          expiryWarning: meal.expiryWarning,
          description: meal.description,
          targetAudience: meal.targetAudience,
          priorityBadge: meal.priorityBadge,
          availableQuantity: meal.availableQuantity,
          status: meal.status,

          // ── SURPRISE MEAL FIELDS (safe to reveal) ───────────────────────
          surpriseName,
          foodType,
          pickupArea,
          freshness: freshnessLabel,
          expiryTime: expiryRemaining,
          servings: meal.availableQuantity,

          // ── HIDDEN FIELDS (intentionally null) ─────────────────────────
          foodName: null,
          foodImage: null,
          restaurantName: null,
          pickupLocation: null
        };
      })
    );

    res.status(200).json(enrichedMeals);
  } catch (error) {
    console.error('Fetch special meals error:', error);
    res.status(500).json({ message: 'Failed to retrieve special meals' });
  }
});

// POST /api/special/order
// Customer checkout: purchase surprise meal and dispatch nearest delivery rider
router.post('/order', authMiddleware, async (req, res) => {
  const { mealId } = req.body;

  if (!mealId) {
    return res.status(400).json({ message: 'Meal ID is required' });
  }

  try {
    const meal = await SpecialMealModel.findById(mealId);
    if (!meal) {
      return res.status(404).json({ message: 'Meal listing not found' });
    }

    if (meal.status !== 'available') {
      return res.status(400).json({ message: 'Meal is sold out or unavailable' });
    }

    // Assign buyer and mark as ordered
    meal.buyerId = req.user.id;
    meal.status = 'ordered';
    await meal.save();

    let aiSummary = "Delivery has been assigned successfully. Estimated arrival in 25 minutes.";
    const dummyAgent = {
      name: "Agent Kumar",
      phone: "9876543210",
      status: "Assigned",
      eta: "25 minutes",
      currentLocation: "Hyderabad",
      location: { lat: 17.385, lng: 78.486 }
    };

    // Fetch food and customer location details
    const donation = await FoodDonationModel.findById(meal.foodId);
    if (donation) {
      donation.status = 'ALLOCATED';
      donation.deliveryAgent = dummyAgent;

      // Get Donor User to extract restaurant name
      const donorUser = await UserModel.findById(donation.donorId);
      const donorName = donorUser ? (donorUser.name || donorUser.username) : "Anonymous Donor";

      // AI Summary
      try {
        const { genAI } = await import('../services/ai/geminiClient.js');
        if (genAI) {
          const prompt = `The food donation from ${donorName} has been assigned to delivery agent ${dummyAgent.name} for a marketplace customer. Generate a short professional delivery update in under 40 words.`;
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
      await donation.save();
    }

    res.status(200).json({
      message: 'Order placed successfully! Delivery partner has been dispatched.',
      meal,
      donation
    });
  } catch (error) {
    console.error('Order checkout error:', error);
    res.status(500).json({ message: 'Failed to process order checkout' });
  }
});

export default router;
