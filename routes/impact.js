import express from 'express';
import FoodDonationModel from '../models/FoodDonation.js';
import DeliveryModel from '../models/Delivery.js';
import { generateImpactSummary } from '../services/ai/impactAgent.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// GET /api/impact
router.get('/', authMiddleware, async (req, res) => {
  try {
    // 1. Fetch all successfully delivered donations
    const deliveredDonations = await FoodDonationModel.find({ status: 'delivered' });
    
    let totalMealsSaved = 0;
    let peopleServed = 0;
    
    deliveredDonations.forEach(donation => {
      totalMealsSaved += donation.servings || 0;
      peopleServed += donation.servings || 0;
    });

    // 2. Fetch completed deliveries count
    const deliveriesCompleted = await DeliveryModel.countDocuments({ status: 'delivered' });

    // 3. Environmental Calculations
    // 1 meal saved is roughly 0.4 kg of food waste saved.
    // 1 kg of food waste prevented avoids roughly 2.5 kg of CO2 equivalent emissions.
    // Therefore, CO2 offset = totalMealsSaved * 0.4 * 2.5 = totalMealsSaved * 1.0 kg of CO2
    const co2Offset = Number((totalMealsSaved * 1.0).toFixed(1));

    const stats = {
      totalMealsSaved,
      peopleServed,
      co2Offset,
      deliveriesCompleted
    };

    // 4. Generate AI impact summary statement
    const summary = await generateImpactSummary(stats);

    res.status(200).json({
      stats,
      summary
    });
  } catch (error) {
    console.error('Fetch impact stats error:', error);
    res.status(500).json({ message: 'Failed to retrieve impact stats' });
  }
});

export default router;
