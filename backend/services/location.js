const cron = require('node-cron');

const startTracking = (io) => {
  cron.schedule('*/30 * * * * *', () => {
    const now = Date.now();
    const staleThreshold = 2 * 60 * 1000;
    
    for (const [userId, location] of global.driverLocations || []) {
      if (now - location.timestamp > staleThreshold) {
        console.log(`Removing stale location for driver ${userId}`);
        global.driverLocations.delete(userId);
      }
    }
  });

  cron.schedule('*/5 * * * *', async () => {
    try {
      const pool = require('../config/database');
      
      const expiredRides = await pool.query(
        `SELECT id FROM rides 
         WHERE status = 'searching' 
         AND created_at < NOW() - INTERVAL '5 minutes'`
      );
      
      for (const ride of expiredRides.rows) {
        await pool.query(
          `UPDATE rides SET status = 'cancelled', 
           cancellation_reason = 'No driver found', 
           cancelled_at = NOW() 
           WHERE id = $1`,
          [ride.id]
        );
        
        io.to(`ride_${ride.id}`).emit('ride_expired', {
          rideId: ride.id,
          message: 'No drivers available. Please try again.'
        });
      }
    } catch (error) {
      console.error('Error cleaning up expired rides:', error);
    }
  });
};

const findNearestDrivers = (pickupLat, pickupLng, radius = 5, limit = 10) => {
  const nearbyDrivers = [];
  const { calculateDistance } = require('../utils/helpers');
  
  for (const [driverId, location] of global.driverLocations || []) {
    const distance = calculateDistance(
      pickupLat, 
      pickupLng, 
      location.lat, 
      location.lng
    );
    
    if (distance <= radius) {
      nearbyDrivers.push({
        driverId,
        distance,
        lat: location.lat,
        lng: location.lng,
        lastUpdate: location.timestamp
      });
    }
  }
  
  nearbyDrivers.sort((a, b) => a.distance - b.distance);
  return nearbyDrivers.slice(0, limit);
};

module.exports = { startTracking, findNearestDrivers };
