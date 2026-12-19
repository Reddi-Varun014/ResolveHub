import mongoose from 'mongoose';

export async function connectDB() {
  const { MONGODB_URI: uri } = process.env;

  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB Atlas.');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB Atlas');

  return mongoose.connection;
}
