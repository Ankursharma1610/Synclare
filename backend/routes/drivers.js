const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware, driverMiddleware } = require('../middleware/auth');

router.post('/go-online', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const { lat, lng, vehicleId } = req.body;
    
    await pool.query(
      `UPDATE drivers SET is_online = true, current_lat = $1, current_lng = $2, 
       current_vehicle_id = $3, updated_at = NOW() WHERE user_id = $4`,
      [lat, lng, vehicleId, req.user.id]
    );
    
    req.io.to('drivers').emit('driver_online', {
      driverId: req.user.id,
      lat,
      lng,
      vehicleType: req.driver.vehicle_type
    });
    
    res.json({ message: 'You are now online.', isOnline: true });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/go-offline', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    await pool.query(
      `UPDATE drivers SET is_online = false, current_lat = NULL, current_lng = NULL, 
       updated_at = NOW() WHERE user_id = $1`,
      [req.user.id]
    );
    
    req.io.to('drivers').emit('driver_offline', { driverId: req.user.id });
    
    res.json({ message: 'You are now offline.', isOnline: false });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/accept-ride/:rideId', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const rideId = req.params.rideId;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND status = $2',
      [rideId, 'searching']
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(400).json({ message: 'Ride not available.' });
    }

    await pool.query(
      `UPDATE rides SET driver_id = $1, status = 'accepted', 
       accepted_at = NOW(), updated_at = NOW() WHERE id = $2`,
      [req.user.id, rideId]
    );
    
    const result = await pool.query(
      `SELECT r.*, d.name as driver_name, d.phone as driver_phone,
              v.vehicle_type, v.vehicle_number, v.vehicle_model
       FROM rides r
       JOIN users d ON d.id = r.driver_id
       LEFT JOIN driver_vehicles v ON v.driver_id = r.driver_id AND v.is_active = true
       WHERE r.id = $1`,
      [rideId]
    );
    
    req.io.to(`user_${result.rows[0].passenger_id}`).emit('ride_accepted', {
      ride: result.rows[0]
    });
    
    res.json({ message: 'Ride accepted.', ride: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/accept-ride', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const { rideId } = req.body;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND status = $2',
      [rideId, 'searching']
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(400).json({ message: 'Ride not available.' });
    }

    await pool.query(
      `UPDATE rides SET driver_id = $1, status = 'accepted', 
       accepted_at = NOW(), updated_at = NOW() WHERE id = $2`,
      [req.user.id, rideId]
    );
    
    const result = await pool.query(
      `SELECT r.*, d.name as driver_name, d.phone as driver_phone,
              v.vehicle_type, v.vehicle_number, v.vehicle_model
       FROM rides r
       JOIN users d ON d.id = r.driver_id
       LEFT JOIN driver_vehicles v ON v.driver_id = r.driver_id AND v.is_active = true
       WHERE r.id = $1`,
      [rideId]
    );
    
    req.io.to(`user_${result.rows[0].passenger_id}`).emit('ride_accepted', {
      ride: result.rows[0]
    });
    
    res.json({ message: 'Ride accepted.', ride: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/reject-ride', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const { rideId } = req.body;
    
    await pool.query(
      `INSERT INTO ride_rejections (ride_id, driver_id, rejected_at)
       VALUES ($1, $2, NOW())`,
      [rideId, req.user.id]
    );
    
    res.json({ message: 'Ride rejected.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/start-ride/:rideId', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const rideId = req.params.rideId;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND driver_id = $2 AND status = $3',
      [rideId, req.user.id, 'accepted']
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(400).json({ message: 'Ride not found or invalid status.' });
    }

    await pool.query(
      `UPDATE rides SET status = 'ongoing', started_at = NOW(), updated_at = NOW() 
       WHERE id = $1`,
      [rideId]
    );
    
    req.io.to(`user_${rideResult.rows[0].passenger_id}`).emit('ride_started', { rideId });
    
    res.json({ message: 'Ride started.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/start-ride', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const { rideId } = req.body;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND driver_id = $2 AND status = $3',
      [rideId, req.user.id, 'accepted']
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(400).json({ message: 'Ride not found or invalid status.' });
    }

    await pool.query(
      `UPDATE rides SET status = 'ongoing', started_at = NOW(), updated_at = NOW() 
       WHERE id = $1`,
      [rideId]
    );
    
    req.io.to(`user_${rideResult.rows[0].passenger_id}`).emit('ride_started', { rideId });
    
    res.json({ message: 'Ride started.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/complete-ride/:rideId', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const rideId = req.params.rideId;
    const { actualDistance = 5, actualDuration = 15 } = req.body;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND driver_id = $2 AND status = $3',
      [rideId, req.user.id, 'ongoing']
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(400).json({ message: 'Ride not found or invalid status.' });
    }

    const ride = rideResult.rows[0];
    const { calculateFare } = require('../utils/helpers');
    const finalFare = calculateFare(actualDistance, actualDuration, ride.vehicle_type, 1);

    await pool.query(
      `UPDATE rides SET status = 'completed', completed_at = NOW(), 
       final_fare = $1, actual_distance = $2, actual_duration = $3, updated_at = NOW()
       WHERE id = $4`,
      [finalFare, actualDistance, actualDuration, rideId]
    );
    
    await pool.query(
      `UPDATE drivers SET total_trips = total_trips + 1, updated_at = NOW() 
       WHERE user_id = $1`,
      [req.user.id]
    );
    
    req.io.to(`user_${ride.passenger_id}`).emit('ride_completed', { 
      rideId, 
      finalFare,
      message: 'Ride completed. Please make payment.'
    });
    
    res.json({ message: 'Ride completed.', finalFare });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/complete-ride', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const { rideId, actualDistance, actualDuration } = req.body;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND driver_id = $2 AND status = $3',
      [rideId, req.user.id, 'ongoing']
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(400).json({ message: 'Ride not found or invalid status.' });
    }

    const ride = rideResult.rows[0];
    const { calculateFare } = require('../utils/helpers');
    const finalFare = calculateFare(actualDistance, actualDuration, ride.vehicle_type, 1);

    await pool.query(
      `UPDATE rides SET status = 'completed', completed_at = NOW(), 
       final_fare = $1, actual_distance = $2, actual_duration = $3, updated_at = NOW()
       WHERE id = $4`,
      [finalFare, actualDistance, actualDuration, rideId]
    );
    
    await pool.query(
      `UPDATE drivers SET total_trips = total_trips + 1, updated_at = NOW() 
       WHERE user_id = $1`,
      [req.user.id]
    );
    
    req.io.to(`user_${ride.passenger_id}`).emit('ride_completed', { 
      rideId, 
      finalFare,
      message: 'Ride completed. Please make payment.'
    });
    
    res.json({ message: 'Ride completed.', finalFare });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/pending-rides', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, p.name as passenger_name, p.phone as passenger_phone
       FROM rides r
       JOIN users p ON p.id = r.passenger_id
       WHERE r.status = 'searching'
       ORDER BY r.created_at DESC`
    );
    
    res.json({ pendingRides: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/update-location', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    await pool.query(
      `UPDATE drivers SET current_lat = $1, current_lng = $2, updated_at = NOW() WHERE user_id = $3`,
      [lat, lng, req.user.id]
    );
    
    res.json({ message: 'Driver location updated.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/earnings', authMiddleware, driverMiddleware, async (req, res) => {
  try {
    const { period = 'daily' } = req.query;
    
    let dateFilter;
    switch(period) {
      case 'daily':
        dateFilter = 'DATE(completed_at) = CURRENT_DATE';
        break;
      case 'weekly':
        dateFilter = 'completed_at >= CURRENT_DATE - INTERVAL \'7 days\'';
        break;
      case 'monthly':
        dateFilter = 'completed_at >= CURRENT_DATE - INTERVAL \'30 days\'';
        break;
      default:
        dateFilter = 'DATE(completed_at) = CURRENT_DATE';
    }
    
    const earningsResult = await pool.query(
      `SELECT COALESCE(SUM(final_fare), 0) as total_earnings,
              COUNT(*) as total_trips,
              COALESCE(AVG(final_fare), 0) as avg_fare
       FROM rides 
       WHERE driver_id = $1 AND status = 'completed' AND ${dateFilter}`,
      [req.user.id]
    );
    
    const tripsResult = await pool.query(
      `SELECT r.*, p.name as passenger_name
       FROM rides r
       JOIN users p ON p.id = r.passenger_id
       WHERE r.driver_id = $1 AND r.status = 'completed' AND ${dateFilter}
       ORDER BY r.completed_at DESC`,
      [req.user.id]
    );
    
    res.json({
      summary: earningsResult.rows[0],
      trips: tripsResult.rows
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/vehicle', authMiddleware, async (req, res) => {
  try {
    const { vehicleType, vehicleNumber, vehicleModel, vehicleColor, year } = req.body;
    
    const vehicleId = require('uuid').v4();
    
    await pool.query(
      `INSERT INTO driver_vehicles (id, driver_id, vehicle_type, vehicle_number, 
       vehicle_model, vehicle_color, year, is_active, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true, NOW())`,
      [vehicleId, req.user.id, vehicleType, vehicleNumber, vehicleModel, vehicleColor, year]
    );
    
    await pool.query(
      `UPDATE drivers SET vehicle_type = $1, vehicle_number = $2, 
       status = 'active', updated_at = NOW() WHERE user_id = $3`,
      [vehicleType, vehicleNumber, req.user.id]
    );
    
    res.json({ message: 'Vehicle added successfully.', vehicleId });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/vehicles', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM driver_vehicles WHERE driver_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    
    res.json({ vehicles: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

module.exports = router;
