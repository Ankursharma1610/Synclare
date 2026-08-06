import { Router, Response } from 'express';
import prisma from '../config/db.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';

const router = Router();

// GET /api/user/profile
router.get('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { driver: true, corporateUser: { include: { company: true } } },
    });

    if (!user) { res.status(404).json({ error: 'User not found' }); return; }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// PUT /api/user/profile
router.put('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, avatarUrl } = req.body;
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: { ...(name && { name }), ...(email && { email }), ...(avatarUrl && { avatarUrl }) },
    });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// POST /api/user/complete-onboarding
router.post('/complete-onboarding', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { name, accountType, companyName, workEmail, employeeId } = req.body;

    if (!name) { res.status(400).json({ error: 'Name is required' }); return; }

    const updateData: any = { name, accountType: accountType || 'commoner' };
    const user = await prisma.user.update({ where: { id: req.userId }, data: updateData });

    // If corporate, create corporate user record
    if (accountType === 'corporate' && companyName && workEmail) {
      // Find or create company
      const domain = workEmail.split('@')[1];
      let company = await prisma.company.findUnique({ where: { domain } });
      if (!company) {
        company = await prisma.company.create({
          data: { name: companyName, domain, billingEmail: workEmail },
        });
      }

      await prisma.corporateUser.upsert({
        where: { userId: user.id },
        update: { companyId: company.id, workEmail, employeeId },
        create: { userId: user.id, companyId: company.id, workEmail, employeeId, verified: true }, // auto-verify in dev
      });
    }

    res.json({ success: true, user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to complete onboarding' });
  }
});

// POST /api/user/switch-role
router.post('/switch-role', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { driver: true },
    });

    if (!user) { res.status(404).json({ error: 'User not found' }); return; }

    const newRole = user.activeRole === 'passenger' ? 'driver' : 'passenger';

    // If switching to driver, must have driver profile
    if (newRole === 'driver' && !user.driver) {
      res.status(400).json({ error: 'Please register as a driver first' });
      return;
    }

    if (newRole === 'driver' && !user.driver?.isApproved) {
      res.status(400).json({ error: 'Your driver account is pending approval' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: req.userId },
      data: { activeRole: newRole, role: 'both' },
    });

    res.json({ success: true, activeRole: updated.activeRole });
  } catch (error) {
    res.status(500).json({ error: 'Failed to switch role' });
  }
});

export default router;
