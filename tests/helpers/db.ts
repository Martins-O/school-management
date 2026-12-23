import { MongoMemoryServer, MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongoServer: MongoMemoryServer;
let mongoReplSet: MongoMemoryReplSet;

export async function startMemoryServer(): Promise<string> {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;
  return uri;
}

export async function stopMemoryServer(): Promise<void> {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop({ doCleanup: true });
  }
}

// Transactions need a replica set. Use this helper in tests that exercise them.
export async function startMemoryReplSet(): Promise<string> {
  mongoReplSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = mongoReplSet.getUri();
  process.env.MONGODB_URI = uri;
  return uri;
}

export async function stopMemoryReplSet(): Promise<void> {
  await mongoose.disconnect();
  if (mongoReplSet) {
    await mongoReplSet.stop({ doCleanup: true });
  }
}

export async function connectTestDb(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI!);
  }
  return mongoose;
}

export async function clearTestDb(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

export async function disconnectTestDb(): Promise<void> {
  await mongoose.disconnect();
}
