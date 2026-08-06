const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const { calculateFare, calculateDistance } = require('../utils/helpers');
const { v4: uuidv4 } = require('uuid');

router.post('/estimate', authMiddleware, async (req, res) => {
  try {
    const { pickupLat, pickupLng, dropLat, dropLng, vehicleType } = req.body;
    
    const distance = calculateDistance(pickupLat, pickupLng, dropLat, dropLng);
    const estimatedDuration = Math.ceil(distance * 3);
    
    const vehicleTypes = ['bike', 'auto', 'cab', 'premium'];
    const estimates = {};
    
    for (const type of vehicleTypes) {
      const baseFare = calculateFare(distance, estimatedDuration, type, 1);
      const surgeFare = calculateFare(distance, estimatedDuration, type, 1.5);
      
      estimates[type] = {
        distance: Math.round(distance * 10) / 10,
        duration: estimatedDuration,
        baseFare,
        surgeFare,
        currency: 'INR'
      };
    }
    
    res.json({ 
      estimates,
      selectedType: vehicleType || 'cab'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/book', authMiddleware, async (req, res) => {
  try {
    const { 
      pickupLat, pickupLng, dropLat, dropLng, 
      pickupAddress, dropAddress, vehicleType,
      isBusinessRide, companyId 
    } = req.body;

    const distance = calculateDistance(pickupLat, pickupLng, dropLat, dropLng);
    const estimatedDuration = Math.ceil(distance * 3);
    const estimatedFare = calculateFare(distance, estimatedDuration, vehicleType, 1);

    const rideId = uuidv4();
    
    await pool.query(
      `INSERT INTO rides (
        id, passenger_id, pickup_lat, pickup_lng, drop_lat, drop_lng,
        pickup_address, drop_address, vehicle_type, estimated_fare,
        estimated_distance, estimated_duration, status, is_business_ride,
        company_id, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'searching', $13, $14, NOW())`,
      [
        rideId, req.user.id, pickupLat, pickupLng, dropLat, dropLng,
        pickupAddress, dropAddress, vehicleType, estimatedFare,
        distance, estimatedDuration, isBusinessRide || false, companyId || null
      ]
    );

    const result = await pool.query(
      `SELECT r.*, u.name as passenger_name, u.phone as passenger_phone
       FROM rides r
       JOIN users u ON u.id = r.passenger_id
       WHERE r.id = $1`,
      [rideId]
    );

    req.io.to('drivers').emit('new_ride_request', {
      ride: result.rows[0]
    });

    res.json({ 
      message: 'Ride booked successfully.',
      ride: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/status/:rideId', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, 
              d.name as driver_name, d.phone as driver_phone,
              v.vehicle_type, v.vehicle_number, v.vehicle_model,
              loc.lat as driver_lat, loc.lng as driver_lng
       FROM rides r
       LEFT JOIN users d ON d.id = r.driver_id
       LEFT JOIN driver_vehicles v ON v.driver_id = r.driver_id AND v.is_active = true
       LEFT JOIN user_locations loc ON loc.user_id = r.driver_id
       WHERE r.id = $1 AND (r.passenger_id = $2 OR r.driver_id = $2)`,
      [req.params.rideId, req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    
    res.json({ ride: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/:rideId', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, 
              d.name as driver_name, d.phone as driver_phone,
              v.vehicle_type, v.vehicle_number, v.vehicle_model,
              loc.lat as driver_lat, loc.lng as driver_lng
       FROM rides r
       LEFT JOIN users d ON d.id = r.driver_id
       LEFT JOIN driver_vehicles v ON v.driver_id = r.driver_id AND v.is_active = true
       LEFT JOIN user_locations loc ON loc.user_id = r.driver_id
       WHERE r.id = $1 AND (r.passenger_id = $2 OR r.driver_id = $2)`,
      [req.params.rideId, req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    
    res.json({ ride: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/:rideId/cancel', authMiddleware, async (req, res) => {
  try {
    const rideId = req.params.rideId;
    const { reason } = req.body;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND passenger_id = $2',
      [rideId, req.user.id]
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    
    const ride = rideResult.rows[0];
    
    if (['completed', 'cancelled'].includes(ride.status)) {
      return res.status(400).json({ message: 'Ride cannot be cancelled.' });
    }

    await pool.query(
      `UPDATE rides SET status = 'cancelled', cancellation_reason = $1, 
       cancelled_at = NOW(), updated_at = NOW() WHERE id = $2`,
      [reason, rideId]
    );
    
    if (ride.driver_id) {
      req.io.to(`user_${ride.driver_id}`).emit('ride_cancelled', { rideId, reason });
    }
    
    res.json({ message: 'Ride cancelled successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/cancel', authMiddleware, async (req, res) => {
  try {
    const { rideId, reason } = req.body;
    
    const rideResult = await pool.query(
      'SELECT * FROM rides WHERE id = $1 AND passenger_id = $2',
      [rideId, req.user.id]
    );
    
    if (rideResult.rows.length === 0) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    
    const ride = rideResult.rows[0];
    
    if (['completed', 'cancelled'].includes(ride.status)) {
      return res.status(400).json({ message: 'Ride cannot be cancelled.' });
    }

    await pool.query(
      `UPDATE rides SET status = 'cancelled', cancellation_reason = $1, 
       cancelled_at = NOW(), updated_at = NOW() WHERE id = $2`,
      [reason, rideId]
    );
    
    if (ride.driver_id) {
      req.io.to(`user_${ride.driver_id}`).emit('ride_cancelled', { rideId, reason });
    }
    
    res.json({ message: 'Ride cancelled successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/history/list', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const result = await pool.query(
      `SELECT r.*, 
              p.name as passenger_name,
              d.name as driver_name,
              pay.amount, pay.status as payment_status
       FROM rides r
       JOIN users p ON p.id = r.passenger_id
       LEFT JOIN users d ON d.id = r.driver_id
       LEFT JOIN payments pay ON pay.ride_id = r.id
       WHERE r.passenger_id = $1 OR r.driver_id = $1
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );
    
    res.json({ rides: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/history', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const result = await pool.query(
      `SELECT r.*, 
              p.name as passenger_name,
              d.name as driver_name,
              pay.amount, pay.status as payment_status
       FROM rides r
       JOIN users p ON p.id = r.passenger_id
       LEFT JOIN users d ON d.id = r.driver_id
       LEFT JOIN payments pay ON pay.ride_id = r.id
       WHERE r.passenger_id = $1 OR r.driver_id = $1
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );
    
    res.json({ rides: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

module.exports = router;
