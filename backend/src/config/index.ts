import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001'),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
  jwtExpiresIn: '7d',
  jwtRefreshExpiresIn: '30d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  nodeEnv: process.env.NODE_ENV || 'development',
  otpExpiryMinutes: 5,
  // Gurugram-optimized pricing (INR)
  pricing: {
    bike: { baseFare: 20, perKm: 7, perMin: 1.0 },
    auto: { baseFare: 30, perKm: 10, perMin: 1.5 },
    cab:  { baseFare: 50, perKm: 14, perMin: 2.5 },
  },
  // Zone-aware matching config
  matching: {
    maxRadiusKm: 7,         // Max pickup distance
    sameZoneRadiusKm: 5,    // Preferred same-zone radius
    timeoutSeconds: 30,
    sameZonePriorityBonus: 3, // km equivalent bonus for same-zone drivers
  },
  // Commute discount
  commuteDiscount: 0.10, // 10% discount for office commute routes
  // Corporate ride driver bonus
  corporateDriverBonus: 0.05, // extra 5% for corporate rides (85% vs 80%)
  // City
  city: {
    name: 'Gurugram',
    state: 'Haryana',
    defaultLat: 28.4595,
    defaultLng: 77.0266,
  },
};
