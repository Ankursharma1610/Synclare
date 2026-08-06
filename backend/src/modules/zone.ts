import { Router, Response } from 'express';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';
import {
  SERVICE_ZONES, METRO_STATIONS, PICKUP_HOTSPOTS, CORPORATE_OFFICES,
  getZoneForCoordinates, getNearbyHotspots, haversineDistance, isPeakHour, getSurgeForZone,
} from '../config/gurugram.js';

const router = Router();

// GET /api/zone/zones — list all service zones with live demand
router.get('/zones', (_req, res: Response) => {
  const peak = isPeakHour();
  const zones = SERVICE_ZONES.map(zone => ({
    ...zone,
    currentSurge: peak ? zone.peakSurge : zone.offpeakSurge,
    demandLevel: peak
      ? (zone.peakSurge >= 1.5 ? 'high' : zone.peakSurge >= 1.2 ? 'medium' : 'low')
      : (zone.offpeakSurge >= 1.5 ? 'high' : zone.offpeakSurge >= 1.2 ? 'medium' : 'low'),
    isPeakHour: peak,
  }));
  res.json({ zones });
});

// GET /api/zone/hotspots — nearby pickup hotspots
router.get('/hotspots', (req, res: Response) => {
  const lat = parseFloat(req.query.lat as string) || 28.4350;
  const lng = parseFloat(req.query.lng as string) || 77.0920;
  const radius = parseFloat(req.query.radius as string) || 3;

  const hotspots = getNearbyHotspots(lat, lng, radius);
  res.json({ hotspots });
});

// GET /api/zone/metro-stations
router.get('/metro-stations', (_req, res: Response) => {
  res.json({ metroStations: METRO_STATIONS });
});

// GET /api/zone/corporate-locations
router.get('/corporate-locations', (_req, res: Response) => {
  res.json({ corporateLocations: CORPORATE_OFFICES });
});

// GET /api/zone/suggestions — smart suggestions based on location
router.get('/suggestions', (req, res: Response) => {
  const lat = parseFloat(req.query.lat as string) || 28.4350;
  const lng = parseFloat(req.query.lng as string) || 77.0920;

  const currentZone = getZoneForCoordinates(lat, lng);
  const peak = isPeakHour();
  const suggestions: any[] = [];

  // Nearest metro
  let nearestMetro = METRO_STATIONS[0];
  let minDist = haversineDistance(lat, lng, nearestMetro.lat, nearestMetro.lng);
  for (const m of METRO_STATIONS) {
    const dist = haversineDistance(lat, lng, m.lat, m.lng);
    if (dist < minDist) { nearestMetro = m; minDist = dist; }
  }
  suggestions.push({
    name: `Ride to ${nearestMetro.name}`,
    lat: nearestMetro.lat, lng: nearestMetro.lng,
    type: 'metro', subtitle: `${Math.round(minDist * 10) / 10} km away • ${nearestMetro.line}`,
  });

  // Cyber City (if not already there)
  if (currentZone?.slug !== 'cyber-city') {
    suggestions.push({
      name: 'Go to Cyber City',
      lat: 28.4945, lng: 77.0886,
      type: 'zone', subtitle: '🏢 Tech hub • Always in demand',
    });
  }

  // Peak hour specific
  if (peak) {
    suggestions.push({
      name: 'HUDA City Centre Metro',
      lat: 28.4594, lng: 77.0725,
      type: 'metro', subtitle: 'Connect to Delhi via Metro',
    });
  }

  // Nearby hotspots
  const hotspots = getNearbyHotspots(lat, lng, 2).slice(0, 3);
  for (const h of hotspots) {
    suggestions.push({
      name: h.name, lat: h.lat, lng: h.lng,
      type: 'hotspot', subtitle: h.address,
    });
  }

  res.json({
    suggestions: suggestions.slice(0, 5),
    currentZone: currentZone?.name || null,
    isPeakHour: peak,
  });
});

// POST /api/zone/saved-locations
router.post('/saved-locations', authMiddleware, async (req: AuthRequest, res: Response) => {
  // Mock implementation — in production, save to DB
  const { label, name, lat, lng, address } = req.body;
  res.json({
    success: true,
    savedLocation: { id: `sl-${Date.now()}`, userId: req.userId, label, name, lat, lng, address },
  });
});

// GET /api/zone/saved-locations
router.get('/saved-locations', authMiddleware, async (req: AuthRequest, res: Response) => {
  // Mock saved locations
  res.json({
    savedLocations: [
      { id: 'sl-1', label: 'home', name: 'Sector 56, Gurugram', lat: 28.4350, lng: 77.0920, address: 'Huda Market, Sector 56' },
      { id: 'sl-2', label: 'office', name: 'DLF Cyber City', lat: 28.4945, lng: 77.0886, address: 'DLF Cyber Hub, Cyber City' },
    ],
  });
});

// DELETE /api/zone/saved-locations/:id
router.delete('/saved-locations/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  res.json({ success: true });
});

// ==========================================
// SCHEDULE ENDPOINTS
// ==========================================

// Mock scheduled rides storage
const scheduledRides: any[] = [];

// POST /api/zone/schedule
router.post('/schedule', authMiddleware, async (req: AuthRequest, res: Response) => {
  const {
    pickupAddress, dropAddress, pickupLat, pickupLng,
    dropLat, dropLng, rideType = 'cab', isBusiness = false,
    scheduleTime, scheduleDays, isRecurring = false,
  } = req.body;

  if (!pickupAddress || !dropAddress || !scheduleTime || !scheduleDays) {
    res.status(400).json({ error: 'Pickup, drop, time and days required' });
    return;
  }

  const schedule = {
    id: `sch-${Date.now()}`,
    userId: req.userId,
    pickupAddress, dropAddress,
    pickupLat, pickupLng, dropLat, dropLng,
    rideType, isBusiness,
    scheduleTime, scheduleDays,
    isRecurring, isActive: true,
    createdAt: new Date().toISOString(),
  };

  scheduledRides.push(schedule);
  res.json({ success: true, schedule });
});

// GET /api/zone/schedule
router.get('/schedule', authMiddleware, async (req: AuthRequest, res: Response) => {
  const userSchedules = scheduledRides.filter(s => s.userId === req.userId);
  res.json({ schedules: userSchedules });
});

// POST /api/zone/schedule/:id/toggle
router.post('/schedule/:id/toggle', authMiddleware, async (req: AuthRequest, res: Response) => {
  const schedule = scheduledRides.find(s => s.id === req.params.id && s.userId === req.userId);
  if (!schedule) { res.status(404).json({ error: 'Schedule not found' }); return; }
  schedule.isActive = !schedule.isActive;
  res.json({ success: true, isActive: schedule.isActive });
});

// DELETE /api/zone/schedule/:id
router.delete('/schedule/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  const idx = scheduledRides.findIndex(s => s.id === req.params.id && s.userId === req.userId);
  if (idx === -1) { res.status(404).json({ error: 'Schedule not found' }); return; }
  scheduledRides.splice(idx, 1);
  res.json({ success: true });
});

// GET /api/zone/demand-heatmap — driver demand data
router.get('/demand-heatmap', (_req, res: Response) => {
  const peak = isPeakHour();
  const heatmap = SERVICE_ZONES
    .filter(z => z.priority !== 'low')
    .map(z => {
      const surge = peak ? z.peakSurge : z.offpeakSurge;
      return {
        zone: z.name,
        slug: z.slug,
        surge,
        demandLevel: surge >= 1.5 ? 'high' : surge >= 1.2 ? 'medium' : 'low',
        bonus: surge >= 1.5 ? 50 : surge >= 1.3 ? 30 : 0,
        isPeakHour: peak,
      };
    })
    .sort((a, b) => b.surge - a.surge);

  res.json({ heatmap });
});

export default router;
