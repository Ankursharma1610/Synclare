import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { config } from './config/index.js';
import { setupSocket } from './socket/index.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './modules/auth.js';
import userRoutes from './modules/user.js';
import rideRoutes from './modules/ride.js';
import driverRoutes from './modules/driver.js';
import paymentRoutes from './modules/payment.js';
import adminRoutes from './modules/admin.js';
import zoneRoutes from './modules/zone.js';

const app = express();
const httpServer = createServer(app);

// Setup Socket.io
const io = setupSocket(httpServer);

// Middleware
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/ride', rideRoutes);
app.use('/api/driver', driverRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/zone', zoneRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
httpServer.listen(config.port, () => {
  console.log(`
╔══════════════════════════════════════════╗
║      🚗 SYNCLARE API SERVER 🚗          ║
║                                          ║
║   Running on http://localhost:${config.port}      ║
║   Environment: ${config.nodeEnv.padEnd(24)}║
║   Socket.io: Ready                       ║
╚══════════════════════════════════════════╝
  `);
});

export { app, io };
