import mongoose from 'mongoose';
import { MockBase } from './mockBase.js';

const COLLECTION = 'specialmeals';

const schemaDefinition = {
  foodId: { type: String, required: true },
  price: { type: Number, required: true, default: 0 },
  suggestedPrice: { type: Number },
  expiryWarning: { type: String },
  description: { type: String },
  targetAudience: { type: String },
  priorityBadge: { type: String },
  availableQuantity: { type: Number, required: true },
  buyerId: { type: String, default: null }, // User ID of customer who bought it
  status: { 
    type: String, 
    enum: ['available', 'ordered', 'delivered'], 
    default: 'available' 
  }
};

let SpecialMealModel;

if (process.env.USE_MEMORY_DB === 'true') {
  class MockSpecialMeal extends MockBase {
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
  SpecialMealModel = MockSpecialMeal;
} else {
  const SpecialMealSchema = new mongoose.Schema(schemaDefinition, { timestamps: true });
  SpecialMealModel = mongoose.model('SpecialMeal', SpecialMealSchema);
}

export default SpecialMealModel;
