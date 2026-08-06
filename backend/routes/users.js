const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.*, d.vehicle_type, d.vehicle_number, d.status as driver_status, 
              d.is_online, d.rating as driver_rating, d.total_trips,
              c.name as company_name, c.domain as company_domain
       FROM users u
       LEFT JOIN drivers d ON d.user_id = u.id
       LEFT JOIN companies c ON c.id = u.company_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    
    res.json({ user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email, profileImage } = req.body;
    
    const result = await pool.query(
      `UPDATE users 
       SET name = COALESCE($1, name),
           email = COALESCE($2, email),
           profile_image = COALESCE($3, profile_image),
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, name, email, phone, role, account_type, profile_image`,
      [name, email, profileImage, req.user.id]
    );
    
    res.json({ message: 'Profile updated.', user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/switch-role', authMiddleware, async (req, res) => {
  try {
    const { role } = req.body;
    
    if (!['passenger', 'driver'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role. Must be passenger or driver.' });
    }

    if (role === 'driver') {
      const driverCheck = await pool.query(
        'SELECT * FROM drivers WHERE user_id = $1',
        [req.user.id]
      );
      
      if (driverCheck.rows.length === 0) {
        await pool.query(
          `INSERT INTO drivers (user_id, status, is_online, created_at)
           VALUES ($1, 'pending', false, NOW())`,
          [req.user.id]
        );
      }
    }
    
    await pool.query(
      'UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2',
      [role, req.user.id]
    );
    
    res.json({ message: `Switched to ${role} mode.`, role });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/location', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT lat, lng, updated_at FROM user_locations WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 1',
      [req.user.id]
    );
    
    res.json({ location: result.rows[0] || null });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/location', authMiddleware, async (req, res) => {
  try {
    const { lat, lng } = req.body;
    
    await pool.query(
      `INSERT INTO user_locations (user_id, lat, lng, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id) 
       DO UPDATE SET lat = $2, lng = $3, updated_at = NOW()`,
      [req.user.id, lat, lng]
    );
    
    res.json({ message: 'Location updated.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

module.exports = router;
