// ==========================================
// GURUGRAM HYPERLOCAL DATA LAYER
// ==========================================
// Service zones, metro stations, pickup hotspots,
// corporate offices, and smart helper functions

export interface ServiceZone {
  id: string;
  name: string;
  slug: string;
  priority: 'high' | 'medium' | 'low';
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  color: string;
  icon: string;
  demandLevel?: 'high' | 'medium' | 'low';
}

export interface MetroStation {
  id: string;
  name: string;
  line: string;
  lat: number;
  lng: number;
  exitGates: string[];
  nearbyZones: string[];
}

export interface PickupHotspot {
  id: string;
  name: string;
  type: 'metro' | 'office' | 'mall' | 'residential' | 'general';
  zoneName: string;
  lat: number;
  lng: number;
  address: string;
  icon: string;
}

export interface CorporateOffice {
  id: string;
  companyName: string;
  campus: string;
  zoneName: string;
  lat: number;
  lng: number;
  address: string;
  gateNames: string[];
}

export interface LocationSuggestion {
  name: string;
  lat: number;
  lng: number;
  type: 'zone' | 'metro' | 'office' | 'saved' | 'hotspot';
  icon: string;
  subtitle?: string;
  color?: string;
}

// ==========================================
// SERVICE ZONES
// ==========================================

export const SERVICE_ZONES: ServiceZone[] = [
  // 🟢 HIGH PRIORITY
  {
    id: 'z-cyber-city',
    name: 'Cyber City',
    slug: 'cyber-city',
    priority: 'high',
    centerLat: 28.4945,
    centerLng: 77.0886,
    radiusKm: 2.0,
    color: '#10B981',
    icon: 'business',
  },
  {
    id: 'z-udyog-vihar',
    name: 'Udyog Vihar',
    slug: 'udyog-vihar',
    priority: 'high',
    centerLat: 28.4941,
    centerLng: 77.0820,
    radiusKm: 2.5,
    color: '#10B981',
    icon: 'construct',
  },
  {
    id: 'z-golf-course',
    name: 'Golf Course Road',
    slug: 'golf-course',
    priority: 'high',
    centerLat: 28.4595,
    centerLng: 77.0966,
    radiusKm: 2.5,
    color: '#10B981',
    icon: 'golf',
  },
  {
    id: 'z-sohna-road',
    name: 'Sohna Road',
    slug: 'sohna-road',
    priority: 'high',
    centerLat: 28.4128,
    centerLng: 77.0586,
    radiusKm: 3.0,
    color: '#10B981',
    icon: 'trail-sign',
  },
  {
    id: 'z-mg-road',
    name: 'MG Road',
    slug: 'mg-road',
    priority: 'high',
    centerLat: 28.4799,
    centerLng: 77.0830,
    radiusKm: 1.5,
    color: '#10B981',
    icon: 'storefront',
  },

  // 🟡 MEDIUM PRIORITY
  {
    id: 'z-sector-14-15',
    name: 'Sector 14 / 15',
    slug: 'sector-14-15',
    priority: 'medium',
    centerLat: 28.4635,
    centerLng: 77.0253,
    radiusKm: 2.0,
    color: '#F59E0B',
    icon: 'grid',
  },
  {
    id: 'z-palam-vihar',
    name: 'Palam Vihar',
    slug: 'palam-vihar',
    priority: 'medium',
    centerLat: 28.4880,
    centerLng: 77.0200,
    radiusKm: 2.5,
    color: '#F59E0B',
    icon: 'home',
  },
  {
    id: 'z-dlf-phases',
    name: 'DLF Phase 1–5',
    slug: 'dlf-phases',
    priority: 'medium',
    centerLat: 28.4680,
    centerLng: 77.0900,
    radiusKm: 3.0,
    color: '#F59E0B',
    icon: 'map',
  },

  // 🔴 LOW PRIORITY
  {
    id: 'z-outskirts',
    name: 'Outskirts / Highways',
    slug: 'outskirts',
    priority: 'low',
    centerLat: 28.4500,
    centerLng: 77.0300,
    radiusKm: 10.0,
    color: '#EF4444',
    icon: 'car',
  },
];

// ==========================================
// METRO STATIONS
// ==========================================

export const METRO_STATIONS: MetroStation[] = [
  {
    id: 'm-huda-city-centre',
    name: 'HUDA City Centre',
    line: 'Yellow Line',
    lat: 28.4594,
    lng: 77.0725,
    exitGates: ['Gate 1 (Main)', 'Gate 2 (IFFCO Chowk side)', 'Gate 3 (Bristol Hotel side)'],
    nearbyZones: ['golf-course', 'dlf-phases'],
  },
  {
    id: 'm-sikanderpur',
    name: 'Sikanderpur',
    line: 'Yellow Line',
    lat: 28.4818,
    lng: 77.0867,
    exitGates: ['Gate 1 (Cyber City side)', 'Gate 2 (MG Road side)'],
    nearbyZones: ['cyber-city', 'mg-road'],
  },
  {
    id: 'm-mg-road',
    name: 'MG Road Metro',
    line: 'Yellow Line',
    lat: 28.4799,
    lng: 77.0830,
    exitGates: ['Gate 1 (MG Road)', 'Gate 2 (Sikanderpur side)'],
    nearbyZones: ['mg-road', 'cyber-city'],
  },
  {
    id: 'm-iffco-chowk',
    name: 'IFFCO Chowk',
    line: 'Yellow Line',
    lat: 28.4729,
    lng: 77.0725,
    exitGates: ['Gate 1', 'Gate 2', 'Gate 3'],
    nearbyZones: ['dlf-phases', 'sector-14-15'],
  },
  {
    id: 'm-guru-dronacharya',
    name: 'Guru Dronacharya',
    line: 'Yellow Line',
    lat: 28.4824,
    lng: 77.0947,
    exitGates: ['Gate 1', 'Gate 2'],
    nearbyZones: ['golf-course', 'dlf-phases'],
  },
];

// ==========================================
// PICKUP HOTSPOTS
// ==========================================

export const PICKUP_HOTSPOTS: PickupHotspot[] = [
  // Metro-based
  { id: 'h-huda-gate1', name: 'HUDA City Centre - Gate 1', type: 'metro', zoneName: 'Golf Course Road', lat: 28.4594, lng: 77.0725, address: 'HUDA City Centre Metro, Gate 1', icon: 'subway' },
  { id: 'h-sikanderpur-gate1', name: 'Sikanderpur Metro - Gate 1', type: 'metro', zoneName: 'Cyber City', lat: 28.4818, lng: 77.0867, address: 'Sikanderpur Metro Station', icon: 'subway' },
  { id: 'h-mg-road-metro', name: 'MG Road Metro - Exit', type: 'metro', zoneName: 'MG Road', lat: 28.4799, lng: 77.0830, address: 'MG Road Metro Station', icon: 'subway' },

  // Office-based
  { id: 'h-cyber-hub', name: 'Cyber Hub', type: 'office', zoneName: 'Cyber City', lat: 28.4943, lng: 77.0886, address: 'DLF Cyber Hub, Cyber City', icon: 'restaurant' },
  { id: 'h-building-8', name: 'DLF Building 8', type: 'office', zoneName: 'Cyber City', lat: 28.4953, lng: 77.0873, address: 'DLF Building 8, Cyber City', icon: 'business' },
  { id: 'h-building-10', name: 'DLF Building 10', type: 'office', zoneName: 'Cyber City', lat: 28.4962, lng: 77.0880, address: 'DLF Building 10, Cyber City', icon: 'business' },
  { id: 'h-udyog-vihar-p4', name: 'Udyog Vihar Phase 4', type: 'office', zoneName: 'Udyog Vihar', lat: 28.4950, lng: 77.0780, address: 'Phase 4, Udyog Vihar', icon: 'business' },
  { id: 'h-udyog-vihar-p5', name: 'Udyog Vihar Phase 5', type: 'office', zoneName: 'Udyog Vihar', lat: 28.4920, lng: 77.0760, address: 'Phase 5, Udyog Vihar', icon: 'business' },

  // Mall-based
  { id: 'h-ambience-mall', name: 'Ambience Mall', type: 'mall', zoneName: 'DLF Phase 1–5', lat: 28.5046, lng: 77.0966, address: 'NH-8, Ambience Mall, Gurugram', icon: 'cart' },
  { id: 'h-mgf-mall', name: 'MGF Metropolitan', type: 'mall', zoneName: 'MG Road', lat: 28.4791, lng: 77.0828, address: 'MG Road, Gurugram', icon: 'cart' },
  { id: 'h-galleria-market', name: 'DLF Galleria', type: 'mall', zoneName: 'DLF Phase 1–5', lat: 28.4680, lng: 77.0900, address: 'DLF Phase 4, Galleria Market', icon: 'cart' },

  // Residential
  { id: 'h-sector-56', name: 'Sector 56 Huda Market', type: 'residential', zoneName: 'Golf Course Road', lat: 28.4350, lng: 77.0920, address: 'Huda Market, Sector 56', icon: 'home' },
  { id: 'h-sector-49', name: 'Sector 49 Chowk', type: 'residential', zoneName: 'Sohna Road', lat: 28.4130, lng: 77.0550, address: 'Main Chowk, Sector 49', icon: 'home' },
  { id: 'h-south-city', name: 'South City 1 Gate', type: 'residential', zoneName: 'Golf Course Road', lat: 28.4480, lng: 77.0899, address: 'Main Gate, South City 1', icon: 'home' },
];

// ==========================================
// CORPORATE OFFICES
// ==========================================

export const CORPORATE_OFFICES: CorporateOffice[] = [
  {
    id: 'co-google',
    companyName: 'Google',
    campus: 'Google Gurugram',
    zoneName: 'Cyber City',
    lat: 28.4952,
    lng: 77.0888,
    address: 'DLF Building 8, Cyber City, Gurugram',
    gateNames: ['Main Gate', 'Side Gate (Parking)'],
  },
  {
    id: 'co-microsoft',
    companyName: 'Microsoft',
    campus: 'Microsoft IDC',
    zoneName: 'Cyber City',
    lat: 28.4940,
    lng: 77.0870,
    address: 'DLF Building 5, Cyber City, Gurugram',
    gateNames: ['Main Gate'],
  },
  {
    id: 'co-paytm',
    companyName: 'Paytm',
    campus: 'Paytm HQ',
    zoneName: 'Sector 14 / 15',
    lat: 28.4620,
    lng: 77.0280,
    address: 'B-121, Sector 14, Gurugram',
    gateNames: ['Main Entrance'],
  },
  {
    id: 'co-zomato',
    companyName: 'Zomato',
    campus: 'Zomato HQ',
    zoneName: 'Cyber City',
    lat: 28.4935,
    lng: 77.0865,
    address: 'Infinity Tower, DLF Cyber City, Gurugram',
    gateNames: ['Tower A', 'Tower B'],
  },
  {
    id: 'co-wipro',
    companyName: 'Wipro',
    campus: 'Wipro Campus',
    zoneName: 'Udyog Vihar',
    lat: 28.4945,
    lng: 77.0800,
    address: 'Plot 2, Udyog Vihar Phase 1, Gurugram',
    gateNames: ['Main Gate', 'Back Gate'],
  },
  {
    id: 'co-airtel',
    companyName: 'Airtel',
    campus: 'Airtel Center',
    zoneName: 'Udyog Vihar',
    lat: 28.4932,
    lng: 77.0810,
    address: 'Plot 16, Udyog Vihar Phase 4, Gurugram',
    gateNames: ['Main Gate'],
  },
  {
    id: 'co-american-express',
    companyName: 'American Express',
    campus: 'AmEx Gurugram',
    zoneName: 'Cyber City',
    lat: 28.4948,
    lng: 77.0890,
    address: 'DLF Building 10, Cyber City, Gurugram',
    gateNames: ['Main Lobby'],
  },
  {
    id: 'co-deloitte',
    companyName: 'Deloitte',
    campus: 'Deloitte Gurugram',
    zoneName: 'Golf Course Road',
    lat: 28.4560,
    lng: 77.0960,
    address: 'Building 10, Tower B, DLF Cyber City, Gurugram',
    gateNames: ['Reception'],
  },
];

// ==========================================
// ALL BROWSABLE LOCATIONS (for search)
// ==========================================

export const GURUGRAM_LOCATIONS: LocationSuggestion[] = [
  // Zones
  ...SERVICE_ZONES.filter(z => z.priority !== 'low').map(z => ({
    name: z.name,
    lat: z.centerLat,
    lng: z.centerLng,
    type: 'zone' as const,
    icon: z.icon,
    subtitle: `${z.priority === 'high' ? '🟢' : '🟡'} ${z.priority.charAt(0).toUpperCase() + z.priority.slice(1)} Priority Zone`,
    color: z.color,
  })),
  // Metro
  ...METRO_STATIONS.map(m => ({
    name: m.name,
    lat: m.lat,
    lng: m.lng,
    type: 'metro' as const,
    icon: 'subway',
    subtitle: `🚇 ${m.line}`,
    color: '#F59E0B',
  })),
  // Hotspots
  ...PICKUP_HOTSPOTS.map(h => ({
    name: h.name,
    lat: h.lat,
    lng: h.lng,
    type: 'hotspot' as const,
    icon: h.icon,
    subtitle: h.address,
    color: '#64748B',
  })),
  // Corporate offices
  ...CORPORATE_OFFICES.map(c => ({
    name: `${c.companyName} — ${c.campus}`,
    lat: c.lat,
    lng: c.lng,
    type: 'office' as const,
    icon: 'business',
    subtitle: c.address,
    color: '#3B82F6',
  })),
];

// ==========================================
// PEAK HOURS CONFIG
// ==========================================

export const PEAK_HOURS = {
  morning: { start: 8, end: 11, label: 'Morning Rush', emoji: '🌅' },
  evening: { start: 17, end: 21, label: 'Evening Rush', emoji: '🌆' },
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/** Haversine distance in km between two coord pairs */
export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Get the zone that contains the given coordinates (nearest zone if within radius) */
export function getZoneForCoordinates(lat: number, lng: number): ServiceZone | null {
  let bestZone: ServiceZone | null = null;
  let bestDist = Infinity;

  for (const zone of SERVICE_ZONES) {
    const dist = haversineDistance(lat, lng, zone.centerLat, zone.centerLng);
    if (dist <= zone.radiusKm && dist < bestDist) {
      bestZone = zone;
      bestDist = dist;
    }
  }

  return bestZone;
}

/** Get nearby pickup hotspots sorted by distance */
export function getNearbyHotspots(lat: number, lng: number, radiusKm: number = 3): PickupHotspot[] {
  return PICKUP_HOTSPOTS
    .map(h => ({ ...h, distance: haversineDistance(lat, lng, h.lat, h.lng) }))
    .filter(h => h.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);
}

/** Get the nearest metro station */
export function getNearestMetro(lat: number, lng: number): MetroStation & { distance: number } {
  let nearest = METRO_STATIONS[0];
  let minDist = haversineDistance(lat, lng, nearest.lat, nearest.lng);

  for (const m of METRO_STATIONS) {
    const dist = haversineDistance(lat, lng, m.lat, m.lng);
    if (dist < minDist) {
      nearest = m;
      minDist = dist;
    }
  }

  return { ...nearest, distance: Math.round(minDist * 10) / 10 };
}

/** Check if current hour is peak time */
export function isPeakHour(): { isPeak: boolean; period: 'morning' | 'evening' | null; label: string } {
  const hour = new Date().getHours();

  if (hour >= PEAK_HOURS.morning.start && hour < PEAK_HOURS.morning.end) {
    return { isPeak: true, period: 'morning', label: `${PEAK_HOURS.morning.emoji} ${PEAK_HOURS.morning.label} (${PEAK_HOURS.morning.start}–${PEAK_HOURS.morning.end} AM)` };
  }
  if (hour >= PEAK_HOURS.evening.start && hour < PEAK_HOURS.evening.end) {
    return { isPeak: true, period: 'evening', label: `${PEAK_HOURS.evening.emoji} ${PEAK_HOURS.evening.label} (${PEAK_HOURS.evening.start - 12}–${PEAK_HOURS.evening.end - 12} PM)` };
  }
  return { isPeak: false, period: null, label: 'Off-peak hours' };
}

/** Get smart location suggestions based on current position */
export function getSmartSuggestions(lat: number, lng: number, savedLocations?: { label: string; name: string; lat: number; lng: number }[]): LocationSuggestion[] {
  const suggestions: LocationSuggestion[] = [];
  const currentZone = getZoneForCoordinates(lat, lng);
  const nearestMetro = getNearestMetro(lat, lng);
  const peak = isPeakHour();

  // "Go Home" if saved
  const home = savedLocations?.find(s => s.label === 'home');
  if (home) {
    suggestions.push({
      name: 'Go Home',
      lat: home.lat,
      lng: home.lng,
      type: 'saved',
      icon: 'home',
      subtitle: home.name,
      color: '#10B981',
    });
  }

  // "Go to Office" if saved
  const office = savedLocations?.find(s => s.label === 'office');
  if (office) {
    suggestions.push({
      name: 'Go to Office',
      lat: office.lat,
      lng: office.lng,
      type: 'saved',
      icon: 'briefcase',
      subtitle: office.name,
      color: '#3B82F6',
    });
  }

  // "Ride to nearest Metro"
  suggestions.push({
    name: `Ride to ${nearestMetro.name}`,
    lat: nearestMetro.lat,
    lng: nearestMetro.lng,
    type: 'metro',
    icon: 'subway',
    subtitle: `${nearestMetro.distance} km away • ${nearestMetro.line}`,
    color: '#F59E0B',
  });

  // Peak hour office suggestion
  if (peak.isPeak && peak.period === 'morning') {
    suggestions.push({
      name: 'Go to Cyber City',
      lat: 28.4945,
      lng: 77.0886,
      type: 'zone',
      icon: 'business',
      subtitle: '🔥 High demand area',
      color: '#EF4444',
    });
  }

  if (peak.isPeak && peak.period === 'evening' && currentZone?.slug === 'cyber-city') {
    // If user is in Cyber City during evening rush, suggest home
    if (home) {
      // Already added above
    } else {
      suggestions.push({
        name: 'Ride to HUDA City Centre',
        lat: 28.4594,
        lng: 77.0725,
        type: 'metro',
        icon: 'subway',
        subtitle: 'Connect to Delhi via Metro',
        color: '#F59E0B',
      });
    }
  }

  // If not in Cyber City, suggest it
  if (currentZone?.slug !== 'cyber-city') {
    suggestions.push({
      name: 'Go to Cyber City',
      lat: 28.4945,
      lng: 77.0886,
      type: 'zone',
      icon: 'business',
      subtitle: '🏢 Tech hub • Always in demand',
      color: '#10B981',
    });
  }

  return suggestions.slice(0, 5);
}

/** Get demand level for a zone at the current time (simulated) */
export function getZoneDemand(zoneSlug: string): { level: 'high' | 'medium' | 'low'; surge: number; label: string } {
  const hour = new Date().getHours();
  const peak = isPeakHour();

  // Simulated demand patterns
  const demandMap: Record<string, { peak: number; offpeak: number }> = {
    'cyber-city': { peak: 1.8, offpeak: 1.2 },
    'udyog-vihar': { peak: 1.6, offpeak: 1.1 },
    'golf-course': { peak: 1.4, offpeak: 1.1 },
    'mg-road': { peak: 1.3, offpeak: hour >= 18 && hour <= 22 ? 1.5 : 1.0 },
    'sohna-road': { peak: 1.3, offpeak: 1.0 },
    'sector-14-15': { peak: 1.2, offpeak: 1.0 },
    'palam-vihar': { peak: 1.1, offpeak: 1.0 },
    'dlf-phases': { peak: 1.3, offpeak: 1.1 },
    'outskirts': { peak: 1.0, offpeak: 1.0 },
  };

  const config = demandMap[zoneSlug] || { peak: 1.0, offpeak: 1.0 };
  const surge = peak.isPeak ? config.peak : config.offpeak;

  let level: 'high' | 'medium' | 'low';
  let label: string;
  if (surge >= 1.5) {
    level = 'high';
    label = '🔴 High Demand';
  } else if (surge >= 1.2) {
    level = 'medium';
    label = '🟡 Moderate Demand';
  } else {
    level = 'low';
    label = '🟢 Normal Demand';
  }

  return { level, surge, label };
}
