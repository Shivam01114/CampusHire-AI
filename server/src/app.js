import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import connectDB from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import jobRoutes from './routes/job.routes.js';
import scanRoutes from './routes/scan.routes.js';

function getAllowedOrigins() {
  const configured = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  return new Set([
    ...configured,
    'https://campus-hire-ai-five.vercel.app',
    'http://localhost:5173',
  ]);
}

export function createApp() {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser requests (curl, server-to-server) and allowlisted origins
        if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) {
          return callback(null, true);
        }
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  // Ensure MongoDB is connected on serverless cold starts
  app.use(async (req, res, next) => {
    if (
      req.path === '/' ||
      req.path === '/api/health' ||
      process.env.SKIP_DB_MIDDLEWARE === 'true' ||
      !process.env.MONGO_URI
    ) {
      return next();
    }

    try {
      await connectDB();
      return next();
    } catch (error) {
      return next(error);
    }
  });

  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'CampusHire AI API is running',
      health: '/api/health',
    });
  });

  app.get('/api/health', (req, res) => {
    res.status(200).json({ success: true, message: 'OK' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/scans', scanRoutes);
  app.use('/api/interviews', interviewRoutes);

  app.use((req, res, next) => {
    const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
    error.statusCode = 404;
    next(error);
  });

  app.use((err, req, res, _next) => {
    const statusCode = err.statusCode || err.status || 500;
    if (statusCode >= 500) {
      console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err);
    }

    res.status(statusCode).json({
      success: false,
      message: statusCode === 500 ? 'Internal server error' : err.message,
    });
  });

  return app;
}
