import mongoose from 'mongoose';
import { MockBase } from './mockBase.js';

const COLLECTION = 'fooddonations';

const schemaDefinition = {
  donorId: { type: String, required: true },
  foodImage: { type: String },
  foodName: { type: String, required: true },
  quantity: { type: String, required: true },
  servings: { type: Number, default: 0 },
  foodType: { type: String, enum: ['Veg', 'Non-Veg', 'Dessert', 'Other'], required: true },
  preparationTime: { type: String },
  expiryTime: { type: String, required: true },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: { type: String, required: true }
  },
  status: { 
    type: String, 
    enum: ['PENDING', 'ACCEPTED', 'ALLOCATED', 'IN_TRANSIT', 'DELIVERED', 'MARKETPLACE', 'pending', 'accepted', 'allocated', 'delivered', 'specialMeal'], 
    default: 'PENDING' 
  },
  analysis: {
    detectedFood: String,
    quantity: String,
    servings: Number,
    freshness: String,
    expiryEstimate: String
  },
  acceptedNgo: { type: String, default: null },
  acceptedTime: { type: Date, default: null },
  acceptedBy: { type: String, default: null },
  deliveryAgent: {
    name: String,
    phone: String,
    status: String,
    eta: String,
    currentLocation: String,
    location: {
      lat: Number,
      lng: Number
    }
  },
  deliverySummary: String
};

let FoodDonationModel;

if (process.env.USE_MEMORY_DB === 'true') {
  class MockFoodDonation extends MockBase {
    constructor(data) {
      super(COLLECTION, data);
    }
    static async find(query) {
      return MockBase.find(COLLECTION, query);
    }
    static async findOne(query) {
      return MockBase.findOne(COLLECTION, query);
    }
    static async findById(id) {
      return MockBase.findById(COLLECTION, id);
    }
    static async findByIdAndUpdate(id, update, options) {
      return MockBase.findByIdAndUpdate(COLLECTION, id, update, options);
    }
    static async create(data) {
      return MockBase.create.call(this, COLLECTION, data);
    }
  }
  FoodDonationModel = MockFoodDonation;
} else {
  const FoodDonationSchema = new mongoose.Schema(schemaDefinition, { timestamps: true });
  FoodDonationModel = mongoose.model('FoodDonation', FoodDonationSchema);
}

export default FoodDonationModel;
