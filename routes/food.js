import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import FoodDonationModel from '../models/FoodDonation.js';
import SpecialMealModel from '../models/SpecialMeal.js';
import DeliveryModel from '../models/Delivery.js';
import { analyzeFoodImage } from '../services/ai/visionAgent.js';
import { discoverNeeds } from '../services/ai/needDiscoveryAgent.js';
import { allocateBestReceiver } from '../services/ai/allocationAgent.js';
import { generateDonorConfirmation, generateAllMessages } from '../services/ai/communicationAgent.js';
import { processToMarketplace } from '../services/ai/marketplaceAgent.js';
import { runAIOrchestrator } from '../services/ai/orchestrator.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// Ensure uploads folder exists
const UPLOADS_DIR = './uploads';
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// POST /api/food/analyze
// Process image and return AI vision analysis before final donation save
router.post('/analyze', authMiddleware, upload.single('foodImage'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Food image is required for analysis' });
  }

  try {
    const imagePath = req.file.path;
    const analysis = await analyzeFoodImage(imagePath);
    
    // Express returns image file path relative to host
    const imageUrl = `/uploads/${req.file.filename}`;

    res.status(200).json({
      message: 'Image analyzed successfully',
      imageUrl,
      analysis
    });
  } catch (error) {
    console.error('Image analysis route error:', error);
    res.status(500).json({ message: 'Error analyzing image' });
  }
});

// POST /api/food/donate
// Finalize and save donation to database. Supports both JSON body and direct file uploads.
router.post('/donate', authMiddleware, upload.single('foodImage'), async (req, res) => {
  try {
    let { 
      foodName, 
      quantity, 
      servings, 
      foodType, 
      preparationTime, 
      expiryTime, 
      location, 
      foodImage, 
      analysis 
    } = req.body;

    // Handle Direct File Upload (if image is uploaded in this request)
    if (req.file) {
      const imagePath = req.file.path;
      const visionResult = await analyzeFoodImage(imagePath);
      const aiAnalysis = (visionResult.success && visionResult.data) ? visionResult.data : null;
      foodImage = `/uploads/${req.file.filename}`;
      
      // Default to AI values if body values are missing
      if (aiAnalysis) {
        foodName = foodName || aiAnalysis.foodName;
        quantity = quantity || aiAnalysis.quantity;
        servings = servings || aiAnalysis.servings;
        expiryTime = expiryTime || aiAnalysis.expiryTime;
        analysis = aiAnalysis;
      }
      foodType = foodType || 'Veg';
    }

    // Safely parse location field
    let locationObj = location;
    if (typeof location === 'string') {
      try {
        locationObj = JSON.parse(location);
      } catch (err) {
        locationObj = null;
      }
    }
    
    if (!locationObj && req.body.latitude && req.body.longitude && req.body.address) {
      locationObj = {
        latitude: Number(req.body.latitude),
        longitude: Number(req.body.longitude),
        address: req.body.address
      };
    }

    if (!foodName || !quantity || !foodType || !expiryTime || !locationObj) {
      return res.status(400).json({ 
        message: 'Missing required donation fields. Ensure foodName, quantity, foodType, expiryTime, and location are provided.' 
      });
    }

    const newDonation = await FoodDonationModel.create({
      donorId: req.user.id,
      foodImage,
      foodName,
      quantity,
      servings: Number(servings) || 0,
      foodType,
      preparationTime: preparationTime || 'Just now',
      expiryTime,
      location: locationObj,
      status: 'PENDING',
      analysis: analysis || {
        detectedFood: foodName,
        quantity,
        servings: Number(servings) || 0,
        freshness: 'Good',
        expiryEstimate: expiryTime
      }
    });

    res.status(201).json({
      message: 'Food donation submitted successfully',
      donation: newDonation
    });
  } catch (error) {
    console.error('Save donation error:', error);
    res.status(500).json({ message: error.message || 'Failed to save food donation' });
  }
});

// GET /api/food/available
// Get all available (pending) food donations
router.get('/available', authMiddleware, async (req, res) => {
  try {
    const available = await FoodDonationModel.find({ status: { $in: ['PENDING', 'pending'] } });
    res.status(200).json(available);
  } catch (error) {
    console.error('Get available donations error:', error);
    res.status(500).json({ message: 'Failed to retrieve available donations' });
  }
});

// PUT /api/food/status
// Update donation status
router.put('/status', authMiddleware, async (req, res) => {
  const { donationId, status } = req.body;

  if (!donationId || !status) {
    return res.status(400).json({ message: 'Donation ID and status are required' });
  }

  try {
    const updated = await FoodDonationModel.findByIdAndUpdate(
      donationId,
      { $set: { status } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    res.status(200).json({
      message: 'Donation status updated successfully',
      donation: updated
    });
  } catch (error) {
    console.error('Update donation status error:', error);
    res.status(500).json({ message: 'Failed to update donation status' });
  }
});

// GET /api/food/my-donations
// Get all donations submitted by the authenticated donor (their history)
router.get('/my-donations', authMiddleware, async (req, res) => {
  try {
    const myDonations = await FoodDonationModel.find({ donorId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.status(200).json(myDonations);
  } catch (error) {
    console.error('Get my donations error:', error);
    res.status(500).json({ message: 'Failed to retrieve your donations' });
  }
});

// POST /api/food/donate-full
// COMPLETE AI PIPELINE: Upload image → Vision Analysis → Need Discovery → Allocation → Confirmation
// Returns everything in one shot: analysis, NGO matches, allocation brief, donor message
router.post('/donate-full', authMiddleware, upload.single('foodImage'), async (req, res) => {
  try {
    // ── Step 1: Parse form fields ──────────────────────────────────────────
    let { foodName, quantity, servings, foodType, preparationTime, expiryTime } = req.body;
    foodType = foodType || 'Veg';

    // Parse location (sent as JSON string from FormData)
    let location;
    if (req.body.location) {
      try { location = JSON.parse(req.body.location); }
      catch { location = null; }
    }
    if (!location && req.body.latitude && req.body.longitude) {
      location = {
        latitude: Number(req.body.latitude),
        longitude: Number(req.body.longitude),
        address: req.body.address || 'Pickup location'
      };
    }
    if (!location) {
      return res.status(400).json({ message: 'Location coordinates are required.' });
    }

    const imagePath = req.file ? req.file.path : null;
    const foodImageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    // Prepare initial donation details
    const donationData = {
      foodName,
      quantity,
      servings: Number(servings) || 10,
      foodType,
      preparationTime: preparationTime || 'Just now',
      expiryTime,
      location
    };

    // ── Step 2: Run AI Orchestrator ───────────────────────────────────────
    console.log('🤖 Invoking runAIOrchestrator...');
    const orchestratorResult = await runAIOrchestrator(donationData, imagePath, req.user.name);

    if (!orchestratorResult.success) {
      return res.status(500).json({ message: orchestratorResult.message || 'Pipeline orchestration failed.' });
    }

    const context = orchestratorResult.data;

    // Determine status: save as PENDING (NGOs must claim it via /ngo/accept route)
    const donationStatus = 'PENDING';
    const finalDonation = context.donation;

    // ── Step 3: Save Donation to DB ────────────────────────────────────────
    const newDonation = await FoodDonationModel.create({
      donorId: req.user.id,
      foodImage: foodImageUrl,
      foodName: finalDonation.foodName,
      quantity: finalDonation.quantity,
      servings: Number(finalDonation.servings) || 0,
      foodType: finalDonation.foodType || 'Veg',
      preparationTime: finalDonation.preparationTime,
      expiryTime: finalDonation.expiryTime,
      location: finalDonation.location,
      status: donationStatus,
      analysis: context.vision ? {
        detectedFood: context.vision.foodName,
        quantity: context.vision.quantity,
        servings: Number(context.vision.servings) || 0,
        freshness: context.vision.freshnessScore || 'Good',
        expiryEstimate: context.vision.expiryTime
      } : {
        detectedFood: finalDonation.foodName,
        quantity: finalDonation.quantity,
        servings: Number(finalDonation.servings) || 0,
        freshness: 'Good',
        expiryEstimate: finalDonation.expiryTime
      }
    });

    console.log('✅ Donation saved to DB:', newDonation._id);

    // ── Step 4: Save Delivery to DB if route was allocated ────────────────────────────
    let newDelivery = null;
    const finalRoute = context.route;
    const finalAllocation = context.allocation;
    if (finalRoute && finalRoute.driver) {
      newDelivery = await DeliveryModel.create({
        deliveryPartner: finalRoute.driver._id,
        donationId: newDonation._id,
        pickupLocation: finalRoute.pickupLocation || context.donation.location,
        dropLocation: finalRoute.dropLocation || context.donation.location,
        status: 'ACCEPTED',
        route: finalRoute.routePoints || [],
        estimatedTime: finalRoute.estimatedTime || '30 mins',
        distance: finalRoute.routeDistance || '2.0 km'
      });
      console.log('✅ Delivery dispatch record created in DB:', newDelivery._id);
    }

    // ── Return complete pipeline result ────────────────────────────────────
    res.status(201).json({
      message: 'Donation successfully processed through full AI pipeline',
      donation: newDonation,
      visionAnalysis: context.vision,
      ngoMatches: context.nearbyNGOs,
      allocation: finalAllocation,
      messages: context.messages,
      donorMessage: context.messages?.donorMessage, // Compatibility with UI success screen
      delivery: newDelivery
    });  } catch (error) {
    console.error('❌ donate-full pipeline error:', error);
    res.status(500).json({ message: error.message || 'Full pipeline failed. Please try again.' });
  }
});

// POST /api/food/check-marketplace
// Check all pending donations. If unclaimed for > 15 minutes, migrate to Marketplace via Marketplace Agent.
router.post('/check-marketplace', authMiddleware, async (req, res) => {
  try {
    const ageLimitMinutes = Number(req.query.maxAgeMinutes) || 15;
    const forceAllPending = req.query.force === 'true';
    
    // Threshold time for unclaimed donations
    const cutoffTime = new Date(Date.now() - ageLimitMinutes * 60 * 1000);
    
    const query = { status: { $in: ['PENDING', 'pending'] } };
    if (!forceAllPending) {
      query.createdAt = { $lte: cutoffTime };
    }
    
    const pendingDonations = await FoodDonationModel.find(query);
    const results = [];
    
    for (const donation of pendingDonations) {
      console.log(`🏪 Marketplace Agent: Migrating unclaimed donation ${donation._id} (${donation.foodName})...`);
      
      // Run Marketplace Agent
      const marketplaceInfo = await processToMarketplace(donation);
      
      // Update donation status to MARKETPLACE
      donation.status = 'MARKETPLACE';
      await donation.save();
      
      // Create SpecialMeal marketplace record
      const specialMeal = await SpecialMealModel.create({
        foodId: donation._id,
        price: marketplaceInfo.suggestedPrice || 49,
        suggestedPrice: marketplaceInfo.suggestedPrice || 49,
        expiryWarning: marketplaceInfo.expiryWarning,
        description: marketplaceInfo.description,
        targetAudience: marketplaceInfo.targetAudience,
        priorityBadge: marketplaceInfo.priorityBadge,
        availableQuantity: donation.servings || 10,
        buyerId: null,
        status: 'available'
      });
      
      results.push({
        donationId: donation._id,
        foodName: donation.foodName,
        specialMeal
      });
    }
    
    res.status(200).json({
      message: `Marketplace Agent check complete. Migrated ${results.length} unclaimed items to the Marketplace.`,
      processed: results
    });
  } catch (error) {
    console.error('Marketplace checker error:', error);
    res.status(500).json({ message: 'Failed to run marketplace agent check.' });
  }
});

export default router;
