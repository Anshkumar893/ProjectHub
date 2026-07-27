import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import projectRoutes from './routes/projects.js';
import milestoneRoutes from './routes/milestones.js';
import updateRoutes from './routes/updates.js';
import notificationRoutes from './routes/notifications.js';
import aiRoutes from './routes/ai.js';

const app = express();
const PORT = process.env.PORT || 8001;

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(compression());

// CORS - allow credentials, dynamic origins
const corsOrigins = process.env.CORS_ORIGINS || '*';
app.use(
  cors({
    origin: corsOrigins === '*' ? true : corsOrigins.split(','),
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Logging
app.use(morgan('dev'));

// Health check
app.get('/api/', (req, res) => {
  res.json({ message: 'Hello World', service: 'ProjectHub Backend', version: '2.0.0-nodejs' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api', milestoneRoutes); // handles /projects/:id/milestones and /milestones/:id
app.use('/api', updateRoutes); // handles /projects/:id/updates and /updates/:id
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Not found' });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✓ ProjectHub server running on http://0.0.0.0:${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});
