import mongoose from 'mongoose';
import { MockBase } from './mockBase.js';

const COLLECTION = 'ngos';

const schemaDefinition = {
  ngoName: { type: String, required: true },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: { type: String, required: true }
  },
  capacity: { type: Number, required: true, default: 50 },
  contact: { type: String, required: true },
  availability: { type: Boolean, default: true }
};

let NGOModel;

if (process.env.USE_MEMORY_DB === 'true') {
  class MockNGO extends MockBase {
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
  NGOModel = MockNGO;
} else {
  const NGOSchema = new mongoose.Schema(schemaDefinition, { timestamps: true });
  NGOModel = mongoose.model('NGO', NGOSchema);
}

export default NGOModel;
