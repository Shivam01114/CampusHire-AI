import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import connectDB from './config/db.js';

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
});

const app = createApp();
const port = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
};

start();
