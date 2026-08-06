import { Router, Response } from 'express';
import prisma from '../config/db.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';

const router = Router();

// POST /api/payment/process
router.post('/process', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { rideId, method = 'cash' } = req.body;
    const ride = await prisma.ride.findUnique({ where: { id: rideId } });
    if (!ride) { res.status(404).json({ error: 'Ride not found' }); return; }

    const payment = await prisma.payment.upsert({
      where: { rideId },
      update: { method, status: 'completed', txnId: `TXN_${Date.now()}` },
      create: {
        rideId, userId: req.userId!, amount: ride.totalFare,
        method, status: 'completed', txnId: `TXN_${Date.now()}`,
      },
    });
    res.json({ success: true, payment });
  } catch (error) {
    res.status(500).json({ error: 'Payment failed' });
  }
});

// GET /api/payment/wallet
router.get('/wallet', authMiddleware, async (_req: AuthRequest, res: Response) => {
  // Mock wallet balance
  res.json({ balance: 500.0, currency: 'INR' });
});

export default router;
