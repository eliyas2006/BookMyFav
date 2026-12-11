import mongoose from 'mongoose';
import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);
export async function connectDatabase(mongoUri) {
  const uri = (mongoUri ?? process.env.MONGO_URI ?? '').trim();
  if (!uri) {
    throw new Error('MONGO_URI is required to connect to MongoDB.');
  }

  // Avoid creating duplicate connections if already connected or connecting
  if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
    return mongoose.connection;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });

    console.log(
      `MongoDB connected: ${conn.connection.host}/${conn.connection.name}`
    );
    return conn.connection;
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    throw error;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('MongoDB disconnected cleanly.');
  }
}
