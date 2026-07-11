import mongoose from 'mongoose';
import { MockBase } from './mockBase.js';

const COLLECTION = 'users';

const schemaDefinition = {
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ['donor', 'ngo', 'delivery', 'customer'] },
  phone: { type: String, required: true },
  location: {
    latitude: Number,
    longitude: Number,
    address: String
  },
  vehicle: { type: String, default: 'Bike' },
  availability: { type: Boolean, default: true },
  currentDeliveries: { type: Number, default: 0 }
};

let UserModel;

if (process.env.USE_MEMORY_DB === 'true') {
  class MockUser extends MockBase {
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
      const existing = await MockBase.findOne(COLLECTION, { email: data.email });
      if (existing) {
        throw new Error('Email already exists');
      }
      return MockBase.create.call(this, COLLECTION, data);
    }
  }
  UserModel = MockUser;
} else {
  const UserSchema = new mongoose.Schema(schemaDefinition, { timestamps: true });
  UserModel = mongoose.model('User', UserSchema);
}

export default UserModel;
