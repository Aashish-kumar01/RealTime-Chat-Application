import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer = null;

export const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/realtime_chat';

  try {
    // Attempt connecting to the configured MongoDB instance
    console.log(`[Database] Attempting connection to MongoDB at: ${primaryUri}`);
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.warn(`[Database] Standard MongoDB connection failed (${err.message}).`);
    console.log('[Database] Starting high-performance embedded MongoDB Memory Server for automatic zero-config fallback...');

    try {
      mongoMemoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'realtime_chat'
        }
      });
      const inMemoryUri = mongoMemoryServer.getUri();
      const conn = await mongoose.connect(inMemoryUri);
      console.log(`[Database] Embedded In-Memory MongoDB Connected successfully: ${inMemoryUri}`);
      return conn;
    } catch (memErr) {
      console.error(`[Database] Critical failure initializing database: ${memErr.message}`);
      process.exit(1);
    }
  }
};

export const closeDB = async () => {
  await mongoose.disconnect();
  if (mongoMemoryServer) {
    await mongoMemoryServer.stop();
  }
};

