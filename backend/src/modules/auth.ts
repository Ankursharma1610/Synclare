import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';
import { config } from '../config/index.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';

const router = Router();

// Generate a 6-digit OTP (mock - always returns 123456 in dev)
function generateOTP(): string {
  if (config.nodeEnv === 'development') return '123456';
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function generateTokens(userId: string, role: string) {
  const accessToken = jwt.sign({ userId, role }, config.jwtSecret, { expiresIn: 60 * 60 * 24 * 7 }); // 7 days
  const refreshToken = jwt.sign({ userId, role }, config.jwtRefreshSecret, { expiresIn: 60 * 60 * 24 * 30 }); // 30 days
  return { accessToken, refreshToken };
}

// POST /api/auth/send-otp
router.post('/send-otp', async (req, res: Response) => {
  try {
    const { phone } = req.body;
    if (!phone || phone.length < 10) {
      res.status(400).json({ error: 'Valid phone number required' });
      return;
    }

    // Find or create user
    let user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await prisma.user.create({ data: { phone } });
    }

    const code = generateOTP();
    const expiresAt = new Date(Date.now() + config.otpExpiryMinutes * 60 * 1000);

    await prisma.otpCode.create({
      data: { userId: user.id, code, phone, expiresAt },
    });

    console.log(`[OTP] Code for ${phone}: ${code}`);

    res.json({
      success: true,
      message: 'OTP sent successfully',
      // In dev, return the OTP for easy testing
      ...(config.nodeEnv === 'development' && { otp: code }),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res: Response) => {
  try {
    const { phone, code } = req.body;
    if (!phone || !code) {
      res.status(400).json({ error: 'Phone and OTP code required' });
      return;
    }

    const otpRecord = await prisma.otpCode.findFirst({
      where: {
        phone,
        code,
        used: false,
        expiresAt: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      res.status(400).json({ error: 'Invalid or expired OTP' });
      return;
    }

    // Mark OTP as used
    await prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { used: true },
    });

    const user = await prisma.user.findUnique({
      where: { phone },
      include: { driver: true, corporateUser: true },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const tokens = generateTokens(user.id, user.activeRole);
    const isNewUser = !user.name || user.name === '';

    res.json({
      success: true,
      ...tokens,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        role: user.role,
        activeRole: user.activeRole,
        accountType: user.accountType,
        avatarUrl: user.avatarUrl,
        isDriver: !!user.driver,
        isDriverApproved: user.driver?.isApproved || false,
        isCorporate: !!user.corporateUser,
        isCorporateVerified: user.corporateUser?.verified || false,
      },
      isNewUser,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token required' });
      return;
    }

    const decoded = jwt.verify(refreshToken, config.jwtRefreshSecret) as { userId: string; role: string };
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const tokens = generateTokens(user.id, user.activeRole);
    res.json({ success: true, ...tokens });
  } catch {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { driver: true, corporateUser: { include: { company: true } } },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      id: user.id,
      phone: user.phone,
      name: user.name,
      email: user.email,
      role: user.role,
      activeRole: user.activeRole,
      accountType: user.accountType,
      avatarUrl: user.avatarUrl,
      driver: user.driver ? {
        vehicleType: user.driver.vehicleType,
        vehicleMake: user.driver.vehicleMake,
        vehicleModel: user.driver.vehicleModel,
        vehicleNumber: user.driver.vehicleNumber,
        isOnline: user.driver.isOnline,
        isApproved: user.driver.isApproved,
        rating: user.driver.rating,
        totalRides: user.driver.totalRides,
        totalEarnings: user.driver.totalEarnings,
      } : null,
      corporate: user.corporateUser ? {
        companyName: user.corporateUser.company.name,
        employeeId: user.corporateUser.employeeId,
        workEmail: user.corporateUser.workEmail,
        verified: user.corporateUser.verified,
      } : null,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

export default router;
