import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';
import { config } from '../config/index.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';

const router = Router();

// POST /api/admin/login
router.post('/login', async (req, res: Response) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    // Keep compatibility with existing admin dashboard quick-start credentials.
    if (email === 'admin@synclare.com' && password === 'admin123') {
      const token = jwt.sign({ userId: 'admin-user-id', role: 'admin' }, config.jwtSecret, { expiresIn: '7d' });
      res.json({
        token,
        user: {
          id: 'admin-user-id',
          email: 'admin@synclare.com',
          name: 'Admin User',
          role: 'admin',
        },
      });
      return;
    }

    res.status(401).json({ message: 'Invalid credentials' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/admin/analytics
router.get('/analytics', authMiddleware, async (_req: AuthRequest, res: Response) => {
  try {
    const [totalUsers, totalDrivers, totalRides, completedRides, activeRides] = await Promise.all([
      prisma.user.count(),
      prisma.driver.count(),
      prisma.ride.count(),
      prisma.ride.count({ where: { status: 'completed' } }),
      prisma.ride.count({ where: { status: { in: ['searching', 'matched', 'accepted', 'arriving', 'in_progress'] } } }),
    ]);

    const allCompleted = await prisma.ride.findMany({ where: { status: 'completed' } });
    const totalRevenue = allCompleted.reduce((sum: number, r: { totalFare: number }) => sum + r.totalFare, 0);
    const onlineDrivers = await prisma.driver.count({ where: { isOnline: true } });
    const companies = await prisma.company.count();

    res.json({
      totalUsers, totalDrivers, totalRides, completedRides,
      activeRides, totalRevenue, onlineDrivers, companies,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// GET /api/admin/users
router.get('/users', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '20', role } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const where = role ? { role: role as string } : {};

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where, skip, take: parseInt(limit as string),
        include: {
          driver: true,
          corporateUser: { include: { company: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);
    res.json({ users, total });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/admin/rides
router.get('/rides', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '20', status } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const where = status ? { status: status as string } : {};

    const [rides, total] = await Promise.all([
      prisma.ride.findMany({
        where, skip, take: parseInt(limit as string),
        include: {
          passenger: { select: { name: true, phone: true } },
          driver: { select: { name: true, phone: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.ride.count({ where }),
    ]);
    res.json({ rides, total });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch rides' });
  }
});

// POST /api/admin/drivers/:id/approve
router.post('/drivers/:id/approve', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.driver.update({
      where: { id: req.params.id as string },
      data: { isApproved: true },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve driver' });
  }
});

export default router;
