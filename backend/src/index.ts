import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { initSocket } from './config/socket';
import { applySecurity } from './middleware/security';
import authRoutes from './routes/auth';
import roomRoutes from './routes/rooms';
import reportRoutes from './routes/reports';
import adminRoutes from './routes/admin';

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

// Security middleware
applySecurity(app);

// Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'campusverse-backend', time: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize Socket.IO and start server
const { httpServer, io } = initSocket(app);

httpServer.listen(PORT, () => {
  console.log(`CampusVerse backend running on http://localhost:${PORT}`);
  console.log(`Socket.IO attached`);
});

export { app, io };
