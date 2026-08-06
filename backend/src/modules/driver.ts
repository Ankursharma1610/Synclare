import { Router, Response } from 'express';
import prisma from '../config/db.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';
import {
  getZoneForCoordinates, isPeakHour, getSurgeForZone,
  haversineDistance, SERVICE_ZONES,
} from '../config/gurugram.js';

const router = Router();

// POST /api/driver/register
router.post('/register', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { vehicleType, vehicleMake, vehicleModel, vehicleNumber, vehicleColor, licenseNumber } = req.body;

    if (!vehicleType || !vehicleNumber || !licenseNumber) {
      res.status(400).json({ error: 'Vehicle type, number, and license required' });
      return;
    }

    const existing = await prisma.driver.findUnique({ where: { userId: req.userId! } });
    if (existing) {
      res.status(400).json({ error: 'Already registered as driver' });
      return;
    }

    const driver = await prisma.driver.create({
      data: {
        userId: req.userId!,
        vehicleType,
        vehicleMake: vehicleMake || '',
        vehicleModel: vehicleModel || '',
        vehicleNumber,
        vehicleColor: vehicleColor || '',
        licenseNumber,
        isApproved: true, // Auto-approve in dev
      },
    });

    await prisma.user.update({
      where: { id: req.userId },
      data: { role: 'both' },
    });

    res.json({ success: true, driver });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to register driver' });
  }
});

// POST /api/driver/go-online
router.post('/go-online', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { lat, lng } = req.body;
    const driver = await prisma.driver.findUnique({ where: { userId: req.userId! } });

    if (!driver) { res.status(404).json({ error: 'Driver not found' }); return; }
    if (!driver.isApproved) { res.status(400).json({ error: 'Not approved yet' }); return; }

    await prisma.driver.update({
      where: { userId: req.userId! },
      data: { isOnline: true, ...(lat && { currentLat: lat }), ...(lng && { currentLng: lng }) },
    });

    // Detect driver's zone
    const zone = lat && lng ? getZoneForCoordinates(lat, lng) : null;
    const peak = isPeakHour();

    res.json({
      success: true,
      isOnline: true,
      zone: zone ? {
        name: zone.name,
        slug: zone.slug,
        priority: zone.priority,
        currentSurge: peak ? zone.peakSurge : zone.offpeakSurge,
      } : null,
      isPeakHour: peak,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to go online' });
  }
});

// POST /api/driver/go-offline
router.post('/go-offline', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.driver.update({
      where: { userId: req.userId! },
      data: { isOnline: false },
    });
    res.json({ success: true, isOnline: false });
  } catch (error) {
    res.status(500).json({ error: 'Failed to go offline' });
  }
});

// POST /api/driver/accept-ride/:rideId
router.post('/accept-ride/:rideId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const ride = await prisma.ride.findUnique({ where: { id: req.params.rideId as string } });

    if (!ride) { res.status(404).json({ error: 'Ride not found' }); return; }
    if (ride.status !== 'matched' && ride.status !== 'searching') {
      res.status(400).json({ error: 'Ride not available' });
      return;
    }

    await prisma.ride.update({
      where: { id: req.params.rideId as string },
      data: { driverId: req.userId!, status: 'accepted' },
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to accept ride' });
  }
});

// POST /api/driver/start-ride/:rideId
router.post('/start-ride/:rideId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.ride.update({
      where: { id: req.params.rideId as string },
      data: { status: 'in_progress', startedAt: new Date() },
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start ride' });
  }
});

// POST /api/driver/complete-ride/:rideId
router.post('/complete-ride/:rideId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const ride = await prisma.ride.update({
      where: { id: req.params.rideId as string },
      data: { status: 'completed', completedAt: new Date() },
    });

    // Update driver stats
    const driver = await prisma.driver.findUnique({ where: { userId: req.userId! } });
    if (driver) {
      // Corporate rides get extra bonus
      const bonusMultiplier = ride.isBusiness ? 0.85 : 0.80; // 85% for corp, 80% regular
      await prisma.driver.update({
        where: { userId: req.userId! },
        data: {
          totalRides: driver.totalRides + 1,
          totalEarnings: driver.totalEarnings + ride.totalFare * bonusMultiplier,
        },
      });
    }

    // Create payment record
    await prisma.payment.create({
      data: {
        rideId: ride.id,
        userId: ride.passengerId,
        amount: ride.totalFare,
        method: 'cash',
        status: 'completed',
      },
    });

    res.json({ success: true, ride });
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete ride' });
  }
});

// GET /api/driver/earnings
router.get('/earnings', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const driver = await prisma.driver.findUnique({ where: { userId: req.userId! } });
    if (!driver) { res.status(404).json({ error: 'Driver not found' }); return; }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [todayRides, weekRides, monthRides] = await Promise.all([
      prisma.ride.findMany({
        where: { driverId: req.userId, status: 'completed', completedAt: { gte: todayStart } },
      }),
      prisma.ride.findMany({
        where: { driverId: req.userId, status: 'completed', completedAt: { gte: weekStart } },
      }),
      prisma.ride.findMany({
        where: { driverId: req.userId, status: 'completed', completedAt: { gte: monthStart } },
      }),
    ]);

    const calcEarnings = (rides: any[]) => rides.reduce((sum, r) => sum + r.totalFare * 0.8, 0);

    // Zone earnings breakdown (simulated from ride addresses)
    const zoneBreakdown = SERVICE_ZONES
      .filter(z => z.priority !== 'low')
      .map(z => {
        const zoneRides = monthRides.filter(r => {
          const zone = getZoneForCoordinates(r.pickupLat, r.pickupLng);
          return zone?.slug === z.slug;
        });
        return {
          zone: z.name,
          slug: z.slug,
          rides: zoneRides.length,
          earnings: Math.round(calcEarnings(zoneRides)),
        };
      })
      .filter(z => z.rides > 0)
      .sort((a, b) => b.earnings - a.earnings);

    res.json({
      totalEarnings: driver.totalEarnings,
      totalRides: driver.totalRides,
      rating: driver.rating,
      today: { rides: todayRides.length, earnings: calcEarnings(todayRides) },
      week: { rides: weekRides.length, earnings: calcEarnings(weekRides) },
      month: { rides: monthRides.length, earnings: calcEarnings(monthRides) },
      zoneBreakdown,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch earnings' });
  }
});

// GET /api/driver/pending-rides — zone-filtered, sorted by proximity
router.get('/pending-rides', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const driver = await prisma.driver.findUnique({ where: { userId: req.userId! } });

    const rides = await prisma.ride.findMany({
      where: {
        status: { in: ['searching', 'matched'] },
        OR: [{ driverId: null }, { driverId: req.userId! }],
      },
      include: {
        passenger: { select: { name: true, phone: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });

    // If driver has location, sort by proximity and add zone info
    let enrichedRides = rides.map(ride => {
      let pickupDistance: number | null = null;
      let zoneName: string | null = null;
      let isSameZone = false;

      const rideZone = getZoneForCoordinates(ride.pickupLat, ride.pickupLng);
      zoneName = rideZone?.name || null;

      if (driver?.currentLat && driver?.currentLng) {
        pickupDistance = Math.round(
          haversineDistance(driver.currentLat, driver.currentLng, ride.pickupLat, ride.pickupLng) * 10
        ) / 10;

        const driverZone = getZoneForCoordinates(driver.currentLat, driver.currentLng);
        isSameZone = !!(driverZone && rideZone && driverZone.slug === rideZone.slug);
      }

      return { ...ride, pickupDistance, zoneName, isSameZone };
    });

    // Filter out rides too far away (>7 km)
    if (driver?.currentLat && driver?.currentLng) {
      enrichedRides = enrichedRides.filter(r => r.pickupDistance === null || r.pickupDistance <= 7);
    }

    // Sort: same zone first, then by distance
    enrichedRides.sort((a, b) => {
      if (a.isSameZone !== b.isSameZone) return a.isSameZone ? -1 : 1;
      if (a.pickupDistance !== null && b.pickupDistance !== null) return a.pickupDistance - b.pickupDistance;
      return 0;
    });

    res.json({ rides: enrichedRides.slice(0, 10) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch pending rides' });
  }
});

// POST /api/driver/update-location
router.post('/update-location', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { lat, lng } = req.body;
    await prisma.driver.update({
      where: { userId: req.userId! },
      data: { currentLat: lat, currentLng: lng },
    });

    // Return zone info with update
    const zone = getZoneForCoordinates(lat, lng);
    const peak = isPeakHour();

    res.json({
      success: true,
      zone: zone ? {
        name: zone.name,
        slug: zone.slug,
        currentSurge: peak ? zone.peakSurge : zone.offpeakSurge,
      } : null,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update location' });
  }
});

// GET /api/driver/demand-heatmap
router.get('/demand-heatmap', authMiddleware, async (_req: AuthRequest, res: Response) => {
  const peak = isPeakHour();
  const heatmap = SERVICE_ZONES
    .filter(z => z.priority !== 'low')
    .map(z => {
      const surge = peak ? z.peakSurge : z.offpeakSurge;
      return {
        zone: z.name,
        slug: z.slug,
        priority: z.priority,
        surge,
        demandLevel: surge >= 1.5 ? 'high' : surge >= 1.2 ? 'medium' : 'low',
        bonus: surge >= 1.5 ? 50 : surge >= 1.3 ? 30 : 0,
        centerLat: z.centerLat,
        centerLng: z.centerLng,
      };
    })
    .sort((a, b) => b.surge - a.surge);

  res.json({ heatmap, isPeakHour: peak });
});

export default router;
