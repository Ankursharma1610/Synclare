// ==========================================
// GURUGRAM HYPERLOCAL DATA (SERVER)
// ==========================================

export interface ZoneConfig {
  name: string;
  slug: string;
  priority: 'high' | 'medium' | 'low';
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  peakSurge: number;
  offpeakSurge: number;
}

export interface MetroStationConfig {
  name: string;
  line: string;
  lat: number;
  lng: number;
}

export interface HotspotConfig {
  name: string;
  type: string;
  zoneName: string;
  lat: number;
  lng: number;
  address: string;
}

export interface CorporateOfficeConfig {
  companyName: string;
  campus: string;
  zoneName: string;
  lat: number;
  lng: number;
  address: string;
}

// ==========================================
// SERVICE ZONES
// ==========================================

export const SERVICE_ZONES: ZoneConfig[] = [
  // High Priority
  { name: 'Cyber City', slug: 'cyber-city', priority: 'high', centerLat: 28.4945, centerLng: 77.0886, radiusKm: 2.0, peakSurge: 1.8, offpeakSurge: 1.2 },
  { name: 'Udyog Vihar', slug: 'udyog-vihar', priority: 'high', centerLat: 28.4941, centerLng: 77.0820, radiusKm: 2.5, peakSurge: 1.6, offpeakSurge: 1.1 },
  { name: 'Golf Course Road', slug: 'golf-course', priority: 'high', centerLat: 28.4595, centerLng: 77.0966, radiusKm: 2.5, peakSurge: 1.4, offpeakSurge: 1.1 },
  { name: 'Sohna Road', slug: 'sohna-road', priority: 'high', centerLat: 28.4128, centerLng: 77.0586, radiusKm: 3.0, peakSurge: 1.3, offpeakSurge: 1.0 },
  { name: 'MG Road', slug: 'mg-road', priority: 'high', centerLat: 28.4799, centerLng: 77.0830, radiusKm: 1.5, peakSurge: 1.3, offpeakSurge: 1.0 },
  // Medium Priority
  { name: 'Sector 14 / 15', slug: 'sector-14-15', priority: 'medium', centerLat: 28.4635, centerLng: 77.0253, radiusKm: 2.0, peakSurge: 1.2, offpeakSurge: 1.0 },
  { name: 'Palam Vihar', slug: 'palam-vihar', priority: 'medium', centerLat: 28.4880, centerLng: 77.0200, radiusKm: 2.5, peakSurge: 1.1, offpeakSurge: 1.0 },
  { name: 'DLF Phase 1–5', slug: 'dlf-phases', priority: 'medium', centerLat: 28.4680, centerLng: 77.0900, radiusKm: 3.0, peakSurge: 1.3, offpeakSurge: 1.1 },
  // Low Priority
  { name: 'Outskirts / Highways', slug: 'outskirts', priority: 'low', centerLat: 28.4500, centerLng: 77.0300, radiusKm: 10.0, peakSurge: 1.0, offpeakSurge: 1.0 },
];

// ==========================================
// METRO STATIONS
// ==========================================

export const METRO_STATIONS: MetroStationConfig[] = [
  { name: 'HUDA City Centre', line: 'Yellow Line', lat: 28.4594, lng: 77.0725 },
  { name: 'Sikanderpur', line: 'Yellow Line', lat: 28.4818, lng: 77.0867 },
  { name: 'MG Road Metro', line: 'Yellow Line', lat: 28.4799, lng: 77.0830 },
  { name: 'IFFCO Chowk', line: 'Yellow Line', lat: 28.4729, lng: 77.0725 },
  { name: 'Guru Dronacharya', line: 'Yellow Line', lat: 28.4824, lng: 77.0947 },
];

// ==========================================
// PICKUP HOTSPOTS
// ==========================================

export const PICKUP_HOTSPOTS: HotspotConfig[] = [
  // Metro
  { name: 'HUDA City Centre - Gate 1', type: 'metro', zoneName: 'Golf Course Road', lat: 28.4594, lng: 77.0725, address: 'HUDA City Centre Metro, Gate 1' },
  { name: 'Sikanderpur Metro - Gate 1', type: 'metro', zoneName: 'Cyber City', lat: 28.4818, lng: 77.0867, address: 'Sikanderpur Metro Station' },
  { name: 'MG Road Metro - Exit', type: 'metro', zoneName: 'MG Road', lat: 28.4799, lng: 77.0830, address: 'MG Road Metro Station' },
  // Offices
  { name: 'Cyber Hub', type: 'office', zoneName: 'Cyber City', lat: 28.4943, lng: 77.0886, address: 'DLF Cyber Hub, Cyber City' },
  { name: 'DLF Building 8', type: 'office', zoneName: 'Cyber City', lat: 28.4953, lng: 77.0873, address: 'DLF Building 8, Cyber City' },
  { name: 'Udyog Vihar Phase 4', type: 'office', zoneName: 'Udyog Vihar', lat: 28.4950, lng: 77.0780, address: 'Phase 4, Udyog Vihar' },
  // Malls
  { name: 'Ambience Mall', type: 'mall', zoneName: 'DLF Phase 1–5', lat: 28.5046, lng: 77.0966, address: 'NH-8, Ambience Mall, Gurugram' },
  { name: 'MGF Metropolitan', type: 'mall', zoneName: 'MG Road', lat: 28.4791, lng: 77.0828, address: 'MG Road, Gurugram' },
  // Residential
  { name: 'Sector 56 Huda Market', type: 'residential', zoneName: 'Golf Course Road', lat: 28.4350, lng: 77.0920, address: 'Huda Market, Sector 56' },
  { name: 'South City 1 Gate', type: 'residential', zoneName: 'Golf Course Road', lat: 28.4480, lng: 77.0899, address: 'Main Gate, South City 1' },
];

// ==========================================
// CORPORATE OFFICES
// ==========================================

export const CORPORATE_OFFICES: CorporateOfficeConfig[] = [
  { companyName: 'Google', campus: 'Google Gurugram', zoneName: 'Cyber City', lat: 28.4952, lng: 77.0888, address: 'DLF Building 8, Cyber City' },
  { companyName: 'Microsoft', campus: 'Microsoft IDC', zoneName: 'Cyber City', lat: 28.4940, lng: 77.0870, address: 'DLF Building 5, Cyber City' },
  { companyName: 'Paytm', campus: 'Paytm HQ', zoneName: 'Sector 14 / 15', lat: 28.4620, lng: 77.0280, address: 'B-121, Sector 14, Gurugram' },
  { companyName: 'Zomato', campus: 'Zomato HQ', zoneName: 'Cyber City', lat: 28.4935, lng: 77.0865, address: 'Infinity Tower, DLF Cyber City' },
  { companyName: 'Wipro', campus: 'Wipro Campus', zoneName: 'Udyog Vihar', lat: 28.4945, lng: 77.0800, address: 'Plot 2, Udyog Vihar Phase 1' },
  { companyName: 'Airtel', campus: 'Airtel Center', zoneName: 'Udyog Vihar', lat: 28.4932, lng: 77.0810, address: 'Plot 16, Udyog Vihar Phase 4' },
  { companyName: 'American Express', campus: 'AmEx Gurugram', zoneName: 'Cyber City', lat: 28.4948, lng: 77.0890, address: 'DLF Building 10, Cyber City' },
  { companyName: 'Deloitte', campus: 'Deloitte Gurugram', zoneName: 'Golf Course Road', lat: 28.4560, lng: 77.0960, address: 'Tower B, DLF Cyber City' },
];

// ==========================================
// PEAK HOURS
// ==========================================

export const PEAK_HOURS = {
  morning: { start: 8, end: 11 },
  evening: { start: 17, end: 21 },
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getZoneForCoordinates(lat: number, lng: number): ZoneConfig | null {
  let bestZone: ZoneConfig | null = null;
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

export function isPeakHour(): boolean {
  const hour = new Date().getHours();
  return (hour >= PEAK_HOURS.morning.start && hour < PEAK_HOURS.morning.end) ||
    (hour >= PEAK_HOURS.evening.start && hour < PEAK_HOURS.evening.end);
}

export function getSurgeForZone(zone: ZoneConfig | null): number {
  if (!zone) return 1.0;
  return isPeakHour() ? zone.peakSurge : zone.offpeakSurge;
}

export function getNearbyHotspots(lat: number, lng: number, radiusKm: number = 3): (HotspotConfig & { distance: number })[] {
  return PICKUP_HOTSPOTS
    .map(h => ({ ...h, distance: haversineDistance(lat, lng, h.lat, h.lng) }))
    .filter(h => h.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);
}
