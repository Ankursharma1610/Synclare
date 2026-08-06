const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { generateToken, comparePassword } = require('../utils/helpers');

const adminOnly = roleMiddleware(['admin']);

// Admin login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // For demo purposes - in production, use proper password hashing
    if (email === 'admin@synclare.com' && password === 'admin123') {
      const token = generateToken('admin-user-id');
      return res.json({
        token,
        user: {
          id: 'admin-user-id',
          email: 'admin@synclare.com',
          name: 'Admin User',
          role: 'admin'
        }
      });
    }
    
    // Check database for admin user
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND role = $2',
      [email, 'admin']
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const user = result.rows[0];
    const isMatch = await comparePassword(password, user.password);
    
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = generateToken(user.id);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/dashboard', authMiddleware, adminOnly, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const usersCount = await pool.query('SELECT COUNT(*) as total FROM users');
    const driversCount = await pool.query('SELECT COUNT(*) as total FROM drivers');
    const ridesCount = await pool.query('SELECT COUNT(*) as total FROM rides');
    const todayRides = await pool.query(
      `SELECT COUNT(*) as total, COALESCE(SUM(final_fare), 0) as revenue 
       FROM rides WHERE DATE(created_at) = $1`,
      [today]
    );
    
    const companiesCount = await pool.query('SELECT COUNT(*) as total FROM companies');
    
    const recentRides = await pool.query(
      `SELECT r.*, p.name as passenger_name, d.name as driver_name
       FROM rides r
       JOIN users p ON p.id = r.passenger_id
       LEFT JOIN users d ON d.id = r.driver_id
       ORDER BY r.created_at DESC
       LIMIT 10`
    );
    
    res.json({
      stats: {
        totalUsers: parseInt(usersCount.rows[0].total),
        totalDrivers: parseInt(driversCount.rows[0].total),
        totalRides: parseInt(ridesCount.rows[0].total),
        todayRides: parseInt(todayRides.rows[0].total),
        todayRevenue: parseFloat(todayRides.rows[0].revenue),
        totalCompanies: parseInt(companiesCount.rows[0].total)
      },
      recentRides: recentRides.rows
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/users', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20, role, status } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    if (role) whereClause += ` AND role = '${role}'`;
    if (status) whereClause += ` AND is_active = ${status === 'active'}`;
    
    const result = await pool.query(
      `SELECT u.*, c.name as company_name
       FROM users u
       LEFT JOIN companies c ON c.id = u.company_id
       ${whereClause}
       ORDER BY u.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    
    const countResult = await pool.query(`SELECT COUNT(*) as total FROM users u ${whereClause}`);
    
    res.json({
      users: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.put('/users/:id/status', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { isActive } = req.body;
    
    await pool.query(
      'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2',
      [isActive, req.params.id]
    );
    
    res.json({ message: `User ${isActive ? 'activated' : 'deactivated'} successfully.` });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/drivers', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    if (status) whereClause += ` AND d.status = '${status}'`;
    
    const result = await pool.query(
      `SELECT d.*, u.name, u.phone, u.email, u.created_at,
              v.vehicle_type, v.vehicle_number, v.vehicle_model
       FROM drivers d
       JOIN users u ON u.id = d.user_id
       LEFT JOIN driver_vehicles v ON v.driver_id = d.user_id AND v.is_active = true
       ${whereClause}
       ORDER BY d.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    
    res.json({ drivers: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.put('/drivers/:id/approve', authMiddleware, adminOnly, async (req, res) => {
  try {
    await pool.query(
      "UPDATE drivers SET status = 'active', updated_at = NOW() WHERE user_id = $1",
      [req.params.id]
    );
    
    res.json({ message: 'Driver approved successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/rides', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    if (status) whereClause += ` AND r.status = '${status}'`;
    if (startDate && endDate) {
      whereClause += ` AND r.created_at BETWEEN '${startDate}' AND '${endDate}'`;
    }
    
    const result = await pool.query(
      `SELECT r.*, p.name as passenger_name, d.name as driver_name,
              pay.status as payment_status
       FROM rides r
       JOIN users p ON p.id = r.passenger_id
       LEFT JOIN users d ON d.id = r.driver_id
       LEFT JOIN payments pay ON pay.ride_id = r.id
       ${whereClause}
       ORDER BY r.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    
    res.json({ rides: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/companies', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = 'WHERE 1=1';
    if (status) whereClause += ` AND status = '${status}'`;
    
    const result = await pool.query(
      `SELECT c.*, 
              (SELECT COUNT(*) FROM users WHERE company_id = c.id) as employee_count,
              (SELECT COUNT(*) FROM rides WHERE company_id = c.id AND is_business_ride = true) as total_rides
       FROM companies c
       ${whereClause}
       ORDER BY c.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    
    res.json({ companies: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.put('/companies/:id/approve', authMiddleware, adminOnly, async (req, res) => {
  try {
    await pool.query(
      "UPDATE companies SET status = 'active', updated_at = NOW() WHERE id = $1",
      [req.params.id]
    );
    
    res.json({ message: 'Company approved successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/analytics', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const revenueData = await pool.query(
      `SELECT DATE(created_at) as date, COALESCE(SUM(final_fare), 0) as revenue, COUNT(*) as rides
       FROM rides 
       WHERE status = 'completed' AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
       GROUP BY DATE(created_at)
       ORDER BY date`
    );
    
    const vehicleStats = await pool.query(
      `SELECT vehicle_type, COUNT(*) as count, COALESCE(SUM(final_fare), 0) as revenue
       FROM rides 
       WHERE status = 'completed'
       GROUP BY vehicle_type`
    );
    
    const topDrivers = await pool.query(
      `SELECT d.user_id, u.name, COUNT(r.id) as total_rides, COALESCE(SUM(r.final_fare), 0) as total_earnings
       FROM drivers d
       JOIN users u ON u.id = d.user_id
       LEFT JOIN rides r ON r.driver_id = d.user_id AND r.status = 'completed'
       GROUP BY d.user_id, u.name
       ORDER BY total_rides DESC
       LIMIT 10`
    );
    
    res.json({
      revenueData: revenueData.rows,
      vehicleStats: vehicleStats.rows,
      topDrivers: topDrivers.rows
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

module.exports = router;
