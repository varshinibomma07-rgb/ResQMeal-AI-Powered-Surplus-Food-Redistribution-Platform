import mongoose from 'mongoose';
import { MockBase } from './mockBase.js';

const COLLECTION = 'deliveries';

const schemaDefinition = {
  deliveryPartner: { type: String, default: null }, // User ID of delivery partner
  donationId: { type: String, required: true },
  pickupLocation: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: { type: String, required: true }
  },
  dropLocation: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: { type: String, required: true }
  },
  status: { 
    type: String, 
    enum: ['PENDING', 'ACCEPTED', 'IN_TRANSIT', 'DELIVERED', 'pending', 'accepted', 'picked_up', 'delivered'], 
    default: 'PENDING' 
  },
  route: [{
    latitude: Number,
    longitude: Number
  }],
  estimatedTime: { type: String }, // e.g. "15 mins"
  distance: { type: String }, // e.g. "4.5 km"
  driverCurrentLocation: {
    latitude: Number,
    longitude: Number
  },
  pickupTime: { type: Date, default: null },
  dropTime: { type: Date, default: null }
};

let DeliveryModel;

if (process.env.USE_MEMORY_DB === 'true') {
  class MockDelivery extends MockBase {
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
  DeliveryModel = MockDelivery;
} else {
  const DeliverySchema = new mongoose.Schema(schemaDefinition, { timestamps: true });
  DeliveryModel = mongoose.model('Delivery', DeliverySchema);
}

export default DeliveryModel;
