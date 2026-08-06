import { Router, Response } from 'express';
import prisma from '../config/db.js';
import { config } from '../config/index.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';
import {
  getZoneForCoordinates, isPeakHour, getSurgeForZone, haversineDistance as geoDistance,
  SERVICE_ZONES, getNearbyHotspots,
} from '../config/gurugram.js';

const router = Router();

// Haversine formula for distance calculation
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Calculate fare with zone-aware surge pricing
function calculateFare(rideType: string, distanceKm: number, durationMin: number, surgeFactor: number = 1.0, isCommute: boolean = false) {
  const rates = config.pricing[rideType as keyof typeof config.pricing] || config.pricing.cab;
  let baseFare = rates.baseFare + (rates.perKm * distanceKm) + (rates.perMin * durationMin);

  // Apply commute/shared route discount (10%)
  if (isCommute) {
    baseFare *= 0.9;
  }

  return Math.round(baseFare * surgeFactor);
}

// Get zone-aware surge factor
function getZoneSurge(pickupLat: number, pickupLng: number): { surgeFactor: number; zoneName: string | null; surgeReason: string } {
  const zone = getZoneForCoordinates(pickupLat, pickupLng);
  const peak = isPeakHour();

  if (!zone) {
    return { surgeFactor: 1.0, zoneName: null, surgeReason: 'Standard pricing' };
  }

  const surgeFactor = peak ? zone.peakSurge : zone.offpeakSurge;
  let surgeReason = 'Standard pricing';

  if (surgeFactor > 1.0) {
    if (peak) {
      const hour = new Date().getHours();
      const period = hour < 12 ? 'Morning rush' : 'Evening rush';
      surgeReason = `${period} hour in ${zone.name} (${surgeFactor}x)`;
    } else {
      surgeReason = `Moderate demand in ${zone.name}`;
    }
  }

  return { surgeFactor, zoneName: zone.name, surgeReason };
}

// POST /api/ride/estimate
router.post('/estimate', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { pickupLat, pickupLng, dropLat, dropLng, rideType = 'cab', isCommute = false } = req.body;

    if (!pickupLat || !pickupLng || !dropLat || !dropLng) {
      res.status(400).json({ error: 'Pickup and drop coordinates required' });
      return;
    }

    const distance = haversineDistance(pickupLat, pickupLng, dropLat, dropLng);
    // Gurugram traffic: ~2.5 min/km off-peak, ~4 min/km peak
    const peak = isPeakHour();
    const duration = Math.ceil(distance * (peak ? 4 : 2.5));

    // Zone-aware surge
    const { surgeFactor, zoneName, surgeReason } = getZoneSurge(pickupLat, pickupLng);

    // Calculate for all ride types
    const estimates = {
      bike: { fare: calculateFare('bike', distance, duration, surgeFactor, isCommute), eta: Math.ceil(distance * 2) },
      auto: { fare: calculateFare('auto', distance, duration, surgeFactor, isCommute), eta: Math.ceil(distance * 2.5) },
      cab: { fare: calculateFare('cab', distance, duration, surgeFactor, isCommute), eta: Math.ceil(distance * 3) },
    };

    // Nearby hotspots for pickup suggestion
    const nearbyHotspots = getNearbyHotspots(pickupLat, pickupLng, 1).slice(0, 3);

    res.json({
      distance: Math.round(distance * 10) / 10,
      duration,
      surgeFactor,
      surgeReason,
      zoneName,
      isPeakHour: peak,
      estimates,
      selectedEstimate: estimates[rideType as keyof typeof estimates] || estimates.cab,
      nearbyHotspots: nearbyHotspots.map(h => ({
        name: h.name,
        type: h.type,
        lat: h.lat,
        lng: h.lng,
        distance: h.distance,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to estimate fare' });
  }
});

// POST /api/ride/book
router.post('/book', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { pickupAddress, dropAddress, pickupLat, pickupLng, dropLat, dropLng, rideType = 'cab', isBusiness = false, isCommute = false } = req.body;

    if (!pickupAddress || !dropAddress || !pickupLat || !pickupLng || !dropLat || !dropLng) {
      res.status(400).json({ error: 'All fields required' });
      return;
    }

    const distance = haversineDistance(pickupLat, pickupLng, dropLat, dropLng);
    const peak = isPeakHour();
    const duration = Math.ceil(distance * (peak ? 4 : 2.5));

    // Zone-aware surge
    const { surgeFactor, zoneName } = getZoneSurge(pickupLat, pickupLng);
    const totalFare = calculateFare(rideType, distance, duration, surgeFactor, isCommute);

    const ride = await prisma.ride.create({
      data: {
        passengerId: req.userId!,
        rideType,
        pickupAddress,
        dropAddress,
        pickupLat,
        pickupLng,
        dropLat,
        dropLng,
        distance: Math.round(distance * 10) / 10,
        duration,
        baseFare: totalFare,
        surgeFactor,
        totalFare,
        isBusiness,
        status: 'searching',
      },
    });

    // If business ride, link to corporate
    if (isBusiness) {
      const corpUser = await prisma.corporateUser.findUnique({ where: { userId: req.userId! } });
      if (corpUser) {
        await prisma.corporateRide.create({
          data: { rideId: ride.id, companyId: corpUser.companyId },
        });
      }
    }

    // Smart matching: prioritize drivers in the same zone, limit pickup distance to 7 km
    setTimeout(async () => {
      try {
        const allDrivers = await prisma.driver.findMany({
          where: { isOnline: true, isApproved: true },
        });

        // Score drivers: prefer same zone, shorter distance
        const scoredDrivers = allDrivers
          .map(driver => {
            if (!driver.currentLat || !driver.currentLng) return null;
            const pickupDist = haversineDistance(
              driver.currentLat, driver.currentLng,
              pickupLat, pickupLng
            );

            // Reject if pickup distance > 7 km
            if (pickupDist > 7) return null;

            const driverZone = getZoneForCoordinates(driver.currentLat, driver.currentLng);
            const sameZone = driverZone && zoneName && driverZone.name === zoneName;

            // Score: lower is better. Same zone gets priority (subtract 3 km equivalent)
            const score = pickupDist - (sameZone ? 3 : 0);

            return { driver, pickupDist, sameZone, score };
          })
          .filter(Boolean)
          .sort((a, b) => a!.score - b!.score);

        if (scoredDrivers.length > 0) {
          const bestMatch = scoredDrivers[0]!;
          await prisma.ride.update({
            where: { id: ride.id },
            data: { driverId: bestMatch.driver.userId, status: 'matched' },
          });
        }
      } catch (e) {
        console.error('Matching error:', e);
      }
    }, 2000);

    res.json({ success: true, ride, zoneName });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to book ride' });
  }
});

// GET /api/ride/:id
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const ride = await prisma.ride.findUnique({
      where: { id: req.params.id as string },
      include: {
        passenger: { select: { id: true, name: true, phone: true, avatarUrl: true } },
        driver: { select: { id: true, name: true, phone: true, avatarUrl: true, driver: true } },
        payment: true,
        locations: { orderBy: { timestamp: 'desc' }, take: 1 },
      },
    });

    if (!ride) { res.status(404).json({ error: 'Ride not found' }); return; }
    res.json(ride);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch ride' });
  }
});

// POST /api/ride/:id/cancel
router.post('/:id/cancel', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { reason } = req.body;
    const ride = await prisma.ride.findUnique({ where: { id: req.params.id as string } });

    if (!ride) { res.status(404).json({ error: 'Ride not found' }); return; }
    if (['completed', 'cancelled'].includes(ride.status)) {
      res.status(400).json({ error: 'Ride cannot be cancelled' });
      return;
    }

    const cancelledBy = ride.passengerId === req.userId ? 'passenger' : 'driver';
    await prisma.ride.update({
      where: { id: req.params.id as string },
      data: { status: 'cancelled', cancelledBy, cancelReason: reason },
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel ride' });
  }
});

// GET /api/ride/history/list
router.get('/history/list', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) { res.status(404).json({ error: 'User not found' }); return; }

    const where = user.activeRole === 'driver'
      ? { driverId: req.userId }
      : { passengerId: req.userId };

    const [rides, total] = await Promise.all([
      prisma.ride.findMany({
        where,
        include: {
          passenger: { select: { name: true, phone: true, avatarUrl: true } },
          driver: { select: { name: true, phone: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.ride.count({ where }),
    ]);

    res.json({ rides, total, page: parseInt(page as string), totalPages: Math.ceil(total / parseInt(limit as string)) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

export default router;
