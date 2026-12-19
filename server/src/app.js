import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import authRoutes from './routes/auth.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import jobRoutes from './routes/job.routes.js';
import scanRoutes from './routes/scan.routes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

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
