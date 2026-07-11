import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { setIO } from './services/socket.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({ origin: '*' }));
app.use(express.json());

// Set up Static folders for uploads
const UPLOADS_DIR = path.resolve('uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
app.use('/uploads', express.static(UPLOADS_DIR));

// 1. Establish Database Connection (Mongoose or Memory Fallback)
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/resqmeal';

try {
  console.log(`🔄 Attempting to connect to MongoDB...`);
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2500 });
  console.log('✅ MongoDB connection successful.');
  process.env.USE_MEMORY_DB = 'false';
} catch (err) {
  console.log('❌ MongoDB Connection failed: ' + err.message);
  console.log('⚠️ Using IN-MEMORY DATABASE FALLBACK. All data will reside in-memory.');
  process.env.USE_MEMORY_DB = 'true';
}

// 2. Dynamic Import of Routes and Seed Services (to ensure USE_MEMORY_DB is evaluated correctly)
const { seedDatabase } = await import('./services/seedData.js');
const authRoutes = (await import('./routes/auth.js')).default;
const foodRoutes = (await import('./routes/food.js')).default;
const ngoRoutes = (await import('./routes/ngo.js')).default;
const deliveryRoutes = (await import('./routes/delivery.js')).default;
const specialRoutes = (await import('./routes/special.js')).default;
const impactRoutes = (await import('./routes/impact.js')).default;

// 3. Seed database with test roles, NGOs, and food logs
await seedDatabase();

// 4. Mount REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/food', foodRoutes);
app.use('/api/ngo', ngoRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/special', specialRoutes);
app.use('/api/impact', impactRoutes);

// Base route for connectivity verification
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    databaseMode: process.env.USE_MEMORY_DB === 'true' ? 'in-memory-fallback' : 'mongodb',
    time: new Date()
  });
});

// 5. Start Background Marketplace Agent Scheduler (checks every 60s for unclaimed donations > 60 mins old)
setInterval(async () => {
  try {
    const FoodDonationModel = (await import('./models/FoodDonation.js')).default;
    const SpecialMealModel = (await import('./models/SpecialMeal.js')).default;
    const { processToMarketplace } = await import('./services/ai/marketplaceAgent.js');

    // 1-hour cutoff: if no NGO claims a donation within 1 hour, move it to Marketplace
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const unclaimed = await FoodDonationModel.find({
      status: { $in: ['PENDING', 'pending'] },
      createdAt: { $lte: oneHourAgo }
    });

    for (const donation of unclaimed) {
      console.log(`[Scheduler] 🏪 Unclaimed donation ${donation._id} (${donation.foodName}) found. Migrating to marketplace...`);
      const info = await processToMarketplace(donation);
      
      donation.status = 'MARKETPLACE';
      await donation.save();

      // Check if a SpecialMeal entry already exists
      const existing = await SpecialMealModel.findOne({ foodId: donation._id.toString() });
      if (!existing) {
        await SpecialMealModel.create({
          foodId: donation._id,
          price: info.suggestedPrice || 49,
          suggestedPrice: info.suggestedPrice || 49,
          expiryWarning: info.expiryWarning,
          description: info.description,
          targetAudience: info.targetAudience,
          priorityBadge: info.priorityBadge,
          availableQuantity: donation.servings || 10,
          buyerId: null,
          status: 'available'
        });
      }
      console.log(`[Scheduler] ✅ Successfully migrated ${donation.foodName} to community marketplace.`);
    }
  } catch (err) {
    console.error('[Scheduler] Error in Marketplace background check:', err);
  }
}, 60000);

// 6. Create HTTP server and attach Socket.IO for real-time delivery tracking
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Store io instance so route handlers can emit events
setIO(io);

io.on('connection', (socket) => {
  console.log(`[Socket.IO] 🔌 Client connected: ${socket.id}`);

  // Client joins a room keyed by donationId to receive live driver location updates
  socket.on('joinDelivery', (donationId) => {
    socket.join(`donation-${donationId}`);
    console.log(`[Socket.IO] 📍 Socket ${socket.id} joined room donation-${donationId}`);
  });

  socket.on('leaveDelivery', (donationId) => {
    socket.leave(`donation-${donationId}`);
    console.log(`[Socket.IO] 🚪 Socket ${socket.id} left room donation-${donationId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] ❌ Client disconnected: ${socket.id}`);
  });
});

// Run server (using httpServer so Socket.IO works over the same port)
httpServer.listen(PORT, () => {
  console.log(`🚀 ResQMeal API server running on http://localhost:${PORT}`);
  console.log(`🔌 Socket.IO real-time tracking active on ws://localhost:${PORT}`);
});
