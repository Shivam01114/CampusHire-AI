import mongoose from 'mongoose';

const connectDB = async () => {
  const uri = process.env.MONGO_URI?.trim();

  if (!uri) {
    throw new Error('MONGO_URI is missing in .env file');
  }

  const connection = await mongoose.connect(uri);
  console.log(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
  );
};

export default connectDB;
