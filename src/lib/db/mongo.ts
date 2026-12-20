import { MongoClient, type Db, type Collection, type Document } from "mongodb";
import { io } from "next/cache";
import { serverEnv, getDbNameFromUri } from "@/lib/env";

const globalForMongo = globalThis as unknown as {
  __taxbdMongoClient?: MongoClient;
  __taxbdMongoPromise?: Promise<MongoClient>;
  __taxbdIndexesEnsured?: boolean;
};

export function getMongoClient(): MongoClient {
  if (!globalForMongo.__taxbdMongoClient) {
    globalForMongo.__taxbdMongoClient = new MongoClient(serverEnv.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 3000,
    });
  }
  return globalForMongo.__taxbdMongoClient;
}

export async function getDb(): Promise<Db> {
  await io();
  const client = getMongoClient();
  if (!globalForMongo.__taxbdMongoPromise) {
    globalForMongo.__taxbdMongoPromise = client.connect().catch((err) => {
      globalForMongo.__taxbdMongoPromise = undefined;
      throw err;
    });
  }
  const connected = await globalForMongo.__taxbdMongoPromise;
  const db = connected.db(getDbNameFromUri(serverEnv.MONGODB_URI));

  if (!globalForMongo.__taxbdIndexesEnsured) {
    globalForMongo.__taxbdIndexesEnsured = true;
    ensureIndexes(db).catch(() => {
      globalForMongo.__taxbdIndexesEnsured = false;
    });
  }

  return db;
}

export async function getCollection<T extends Document = Document>(
  name: string
): Promise<Collection<T>> {
  const db = await getDb();
  return db.collection<T>(name);
}

async function ensureIndexes(db: Db) {
  await Promise.allSettled([
    db.collection("calculation").createIndex({ userId: 1, createdAt: -1 }),
    db.collection("calculation").createIndex({ assessmentYear: 1 }),
    db.collection("tax_rule_set").createIndex({ assessmentYear: 1, status: 1 }),
    db.collection("audit_log").createIndex({ createdAt: -1 }),
    db.collection("content_item").createIndex({ type: 1, published: 1, order: 1 }),
    db.collection("user").createIndex({ role: 1, status: 1 }),
  ]);
}
