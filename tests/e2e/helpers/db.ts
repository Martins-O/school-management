import { MongoClient, ObjectId, Db } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/schoolmanagement';
let client: MongoClient;
let db: Db;

export async function connectTestDb(): Promise<Db> {
  if (db) return db;
  client = new MongoClient(MONGODB_URI);
  await client.connect();
  db = client.db();
  return db;
}

export async function disconnectTestDb(): Promise<void> {
  if (client) await client.close();
}

export async function clearCollection(name: string): Promise<void> {
  const database = await connectTestDb();
  await database.collection(name).deleteMany({});
}

export async function clearAllCollections(): Promise<void> {
  const database = await connectTestDb();
  const collections = await database.listCollections().toArray();
  for (const col of collections) {
    await database.collection(col.name).deleteMany({});
  }
}

export function createObjectId(): ObjectId {
  return new ObjectId();
}

export async function insertDocument<T extends Record<string, unknown>>(
  collection: string,
  doc: T,
): Promise<T & { _id: ObjectId }> {
  const database = await connectTestDb();
  const result = await database.collection(collection).insertOne(doc as never);
  return { ...doc, _id: result.insertedId };
}
