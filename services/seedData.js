import bcryptjs from 'bcryptjs';
import UserModel from '../models/User.js';
import NGOModel from '../models/NGO.js';
import FoodDonationModel from '../models/FoodDonation.js';
import DeliveryModel from '../models/Delivery.js';
import SpecialMealModel from '../models/SpecialMeal.js';
import { memoryStore } from '../models/mockBase.js';

export async function seedDatabase() {
  try {
    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash('password123', salt);

    // 1. Define Default Users
    const defaultUsers = [
      {
        name: 'John Donor',
        email: 'donor@resqmeal.com',
        password: hashedPassword,
        role: 'donor',
        phone: '+1 555-0199',
        location: { latitude: 12.9715, longitude: 77.5946, address: 'Central Residency, M.G. Road, Bengaluru' }
      },
      {
        name: 'Hope NGO Coordinator',
        email: 'ngo@resqmeal.com',
        password: hashedPassword,
        role: 'ngo',
        phone: '+1 555-0211',
        location: { latitude: 12.9784, longitude: 77.5902, address: 'Hope Care Center, Queens Road, Bengaluru' }
      },
      {
        name: 'Dave Delivery',
        email: 'delivery@resqmeal.com',
        password: hashedPassword,
        role: 'delivery',
        phone: '+1 555-0322',
        location: { latitude: 12.9740, longitude: 77.5960, address: 'Delivery Hub, Indiranagar, Bengaluru' },
        vehicle: 'E-Bike',
        availability: true,
        currentDeliveries: 0
      },
      {
        name: 'Sarah Customer',
        email: 'customer@resqmeal.com',
        password: hashedPassword,
        role: 'customer',
        phone: '+1 555-0455',
        location: { latitude: 12.9652, longitude: 77.6011, address: 'Richmond Town, Bengaluru' }
      }
    ];

    // 2. Define Default NGOs
    const defaultNgos = [
      {
        ngoName: 'Hope Orphanage & Care',
        location: { latitude: 12.9784, longitude: 77.5902, address: 'Hope Care Center, Queens Road, Bengaluru' },
        capacity: 40,
        contact: '+1 555-0211',
        availability: true
      },
      {
        ngoName: 'Grace Old Age Home',
        location: { latitude: 12.9652, longitude: 77.6011, address: 'Richmond Town, Bengaluru' },
        capacity: 30,
        contact: '+1 555-0677',
        availability: true
      },
      {
        ngoName: 'Feeding Hands Shelter',
        location: { latitude: 12.9810, longitude: 77.5990, address: 'Cantonment Area, Bengaluru' },
        capacity: 60,
        contact: '+1 555-0899',
        availability: true
      }
    ];

    if (process.env.USE_MEMORY_DB === 'true') {
      // In-Memory Seeding
      memoryStore.users = [];
      memoryStore.ngos = [];
      memoryStore.fooddonations = [];
      memoryStore.deliveries = [];
      memoryStore.specialmeals = [];

      for (const u of defaultUsers) {
        await UserModel.create(u);
      }
      for (const n of defaultNgos) {
        await NGOModel.create(n);
      }

      console.log('🌱 In-Memory Database successfully seeded.');
      seedInitialMockDonations();
    } else {
      // MongoDB Seeding
      const userCount = await UserModel.countDocuments();
      if (userCount === 0) {
        for (const u of defaultUsers) {
          await UserModel.create(u);
        }
        console.log('🌱 MongoDB Users seeded.');
      }

      const ngoCount = await NGOModel.countDocuments();
      if (ngoCount === 0) {
        for (const n of defaultNgos) {
          await NGOModel.create(n);
        }
        console.log('🌱 MongoDB NGOs seeded.');
      }
      
      const donationCount = await FoodDonationModel.countDocuments();
      if (donationCount === 0) {
        await seedMongoInitialDonations();
      }
    }
  } catch (err) {
    console.error('Error seeding database:', err);
  }
}

function seedInitialMockDonations() {
  // Let's create 1 completed delivery donation to give initial impact numbers, 1 active donation for NGO dashboard, and 1 special meal
  const donor = memoryStore.users.find(u => u.role === 'donor');
  if (!donor) return;

  const ngo = memoryStore.ngos[0];

  // 1. Delivered donation (to seed impact dashboard numbers)
  const donation1 = {
    _id: 'mock_don_1',
    donorId: donor._id,
    foodName: 'Mixed Vegetable Pulao',
    quantity: '8 kg',
    servings: 20,
    foodType: 'Veg',
    preparationTime: 'Today, 11:00 AM',
    expiryTime: 'In 6 hours',
    location: donor.location,
    status: 'delivered',
    analysis: {
      detectedFood: 'Pulao and Veggies',
      quantity: '8 kg',
      servings: 20,
      freshness: 'Excellent',
      expiryEstimate: '6 hours'
    },
    createdAt: new Date(Date.now() - 2 * 3600000)
  };
  memoryStore.fooddonations.push(donation1);

  const delivery1 = {
    _id: 'mock_del_1',
    donationId: 'mock_don_1',
    deliveryPartner: 'mock_delivery_partner',
    pickupLocation: donor.location,
    dropLocation: ngo.location,
    status: 'delivered',
    route: [donor.location, ngo.location],
    distance: '1.2 km',
    estimatedTime: '8 mins'
  };
  memoryStore.deliveries.push(delivery1);

  // 2. Pending donation (visible on NGO dashboard)
  const donation2 = {
    _id: 'mock_don_2',
    donorId: donor._id,
    foodName: 'Wheat Chapati & Paneer Masala',
    quantity: '5 kg',
    servings: 15,
    foodType: 'Veg',
    preparationTime: 'Today, 12:30 PM',
    expiryTime: 'In 10 hours',
    location: donor.location,
    status: 'pending',
    analysis: {
      detectedFood: 'Paneer Gravy & Flatbreads',
      quantity: '5 kg',
      servings: 15,
      freshness: 'Good',
      expiryEstimate: '10 hours'
    },
    createdAt: new Date()
  };
  memoryStore.fooddonations.push(donation2);

  // 3. Special Meal (visible on Customer Marketplace)
  const donation3 = {
    _id: 'mock_don_3',
    donorId: donor._id,
    foodName: 'Spiced Chicken Biryani',
    quantity: '10 kg',
    servings: 25,
    foodType: 'Non-Veg',
    preparationTime: 'Today, 10:00 AM',
    expiryTime: 'In 2 hours',
    location: { latitude: 12.9730, longitude: 77.6080, address: 'Empire Hotel, MG Road, Bengaluru' },
    status: 'specialMeal',
    analysis: {
      detectedFood: 'Chicken Biryani',
      quantity: '10 kg',
      servings: 25,
      freshness: 'Fair',
      expiryEstimate: '2 hours'
    },
    createdAt: new Date(Date.now() - 3 * 3600000)
  };
  memoryStore.fooddonations.push(donation3);

  const specialMeal = {
    _id: 'mock_spec_1',
    foodId: 'mock_don_3',
    price: 49,
    availableQuantity: 25,
    buyerId: null,
    status: 'available'
  };
  memoryStore.specialmeals.push(specialMeal);
}

async function seedMongoInitialDonations() {
  const donor = await UserModel.findOne({ role: 'donor' });
  if (!donor) return;

  const ngo = await NGOModel.findOne();
  if (!ngo) return;

  // 1. Delivered donation
  const don1 = await FoodDonationModel.create({
    donorId: donor._id,
    foodName: 'Mixed Vegetable Pulao',
    quantity: '8 kg',
    servings: 20,
    foodType: 'Veg',
    preparationTime: 'Today, 11:00 AM',
    expiryTime: 'In 6 hours',
    location: donor.location,
    status: 'delivered',
    analysis: {
      detectedFood: 'Pulao and Veggies',
      quantity: '8 kg',
      servings: 20,
      freshness: 'Excellent',
      expiryEstimate: '6 hours'
    }
  });

  await DeliveryModel.create({
    donationId: don1._id,
    deliveryPartner: 'system_seed_delivery',
    pickupLocation: donor.location,
    dropLocation: ngo.location,
    status: 'delivered',
    route: [donor.location, ngo.location],
    distance: '1.2 km',
    estimatedTime: '8 mins'
  });

  // 2. Pending donation
  await FoodDonationModel.create({
    donorId: donor._id,
    foodName: 'Wheat Chapati & Paneer Masala',
    quantity: '5 kg',
    servings: 15,
    foodType: 'Veg',
    preparationTime: 'Today, 12:30 PM',
    expiryTime: 'In 10 hours',
    location: donor.location,
    status: 'pending',
    analysis: {
      detectedFood: 'Paneer Gravy & Flatbreads',
      quantity: '5 kg',
      servings: 15,
      freshness: 'Good',
      expiryEstimate: '10 hours'
    }
  });

  // 3. Special Meal
  const don3 = await FoodDonationModel.create({
    donorId: donor._id,
    foodName: 'Spiced Chicken Biryani',
    quantity: '10 kg',
    servings: 25,
    foodType: 'Non-Veg',
    preparationTime: 'Today, 10:00 AM',
    expiryTime: 'In 2 hours',
    location: { latitude: 12.9730, longitude: 77.6080, address: 'Empire Hotel, MG Road, Bengaluru' },
    status: 'specialMeal',
    analysis: {
      detectedFood: 'Chicken Biryani',
      quantity: '10 kg',
      servings: 25,
      freshness: 'Fair',
      expiryEstimate: '2 hours'
    }
  });

  await SpecialMealModel.create({
    foodId: don3._id,
    price: 49,
    availableQuantity: 25,
    buyerId: null,
    status: 'available'
  });

  console.log('🌱 MongoDB initial donations and special meals seeded.');
}
