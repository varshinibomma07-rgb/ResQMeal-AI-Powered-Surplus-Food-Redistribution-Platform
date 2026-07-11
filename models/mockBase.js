// In-memory data store
export const memoryStore = {
  users: [],
  fooddonations: [],
  ngos: [],
  deliveries: [],
  specialmeals: []
};

export class MockBase {
  constructor(collectionName, data = {}) {
    this._collectionName = collectionName;
    Object.assign(this, data);
    if (!this._id) {
      this._id = 'mock_' + Math.random().toString(36).substring(2, 11);
    }
    if (!this.createdAt) this.createdAt = new Date();
  }

  async save() {
    const list = memoryStore[this._collectionName];
    const idx = list.findIndex(item => item._id === this._id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...this };
    } else {
      list.push(this);
    }
    return this;
  }

  static getList(collectionName) {
    return memoryStore[collectionName];
  }

  static async find(collectionName, query = {}) {
    const list = memoryStore[collectionName];
    return list.filter(item => {
      for (let key in query) {
        // Simple equality check
        if (query[key] !== undefined && item[key] !== query[key]) {
          // Check for nested properties or arrays if needed, but equality is enough for basic routes
          if (typeof query[key] === 'object' && query[key] !== null) {
            // Check nested logic (e.g. status: { $ne: 'delivered' })
            if (query[key].$ne !== undefined && item[key] === query[key].$ne) return false;
            if (query[key].$in !== undefined && !query[key].$in.includes(item[key])) return false;
          } else {
            return false;
          }
        }
      }
      return true;
    });
  }

  static async findOne(collectionName, query = {}) {
    const results = await this.find(collectionName, query);
    return results[0] || null;
  }

  static async findById(collectionName, id) {
    const list = memoryStore[collectionName];
    return list.find(item => item._id === id) || null;
  }

  static async findByIdAndUpdate(collectionName, id, update, options = {}) {
    const list = memoryStore[collectionName];
    const idx = list.findIndex(item => item._id === id);
    if (idx === -1) return null;
    
    // Support mongoose style updates like $set
    let fieldsToUpdate = update;
    if (update.$set) {
      fieldsToUpdate = { ...update.$set };
    }
    
    list[idx] = { ...list[idx], ...fieldsToUpdate };
    return list[idx];
  }

  static async create(collectionName, data) {
    const instance = new this(collectionName, data);
    await instance.save();
    return instance;
  }

  static async deleteOne(collectionName, query = {}) {
    const list = memoryStore[collectionName];
    const idx = list.findIndex(item => {
      for (let key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
    if (idx !== -1) {
      list.splice(idx, 1);
      return { deletedCount: 1 };
    }
    return { deletedCount: 0 };
  }
}
