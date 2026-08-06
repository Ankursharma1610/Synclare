const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

router.post('/register', authMiddleware, async (req, res) => {
  try {
    const { name, domain, address, contactEmail, contactPhone } = req.body;
    
    const companyId = require('uuid').v4();
    
    await pool.query(
      `INSERT INTO companies (id, name, domain, address, contact_email, contact_phone, 
       status, created_at) VALUES ($1, $2, $3, $4, $5, $6, 'pending', NOW())`,
      [companyId, name, domain, address, contactEmail, contactPhone]
    );
    
    await pool.query(
      'UPDATE users SET company_id = $1, account_type = $2, updated_at = NOW() WHERE id = $3',
      [companyId, 'corporate', req.user.id]
    );
    
    res.json({ message: 'Company registration submitted for approval.', companyId });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, 
              (SELECT COUNT(*) FROM users WHERE company_id = c.id) as employee_count,
              (SELECT COUNT(*) FROM rides WHERE company_id = c.id AND is_business_ride = true) as total_rides
       FROM companies c
       JOIN users u ON u.company_id = c.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No company profile found.' });
    }
    
    res.json({ company: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/rides', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;
    
    let dateFilter = '';
    if (startDate && endDate) {
      dateFilter = `AND r.created_at BETWEEN '${startDate}' AND '${endDate}'`;
    }
    
    const result = await pool.query(
      `SELECT r.*, u.name as employee_name, p.amount
       FROM rides r
       JOIN users u ON u.id = r.passenger_id
       LEFT JOIN payments p ON p.ride_id = r.id
       WHERE r.company_id = (SELECT company_id FROM users WHERE id = $1)
         AND r.is_business_ride = true ${dateFilter}
       ORDER BY r.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );
    
    res.json({ rides: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/invoice', authMiddleware, async (req, res) => {
  try {
    const { month, year } = req.query;
    
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_rides,
        COALESCE(SUM(r.final_fare), 0) as total_amount,
        COALESCE(SUM(r.estimated_fare), 0) as estimated_amount,
        COUNT(DISTINCT r.passenger_id) as unique_employees
       FROM rides r
       JOIN users u ON u.id = $1
       WHERE r.company_id = u.company_id
         AND r.is_business_ride = true
         AND r.status = 'completed'
         AND EXTRACT(MONTH FROM r.completed_at) = $2
         AND EXTRACT(YEAR FROM r.completed_at) = $3`,
      [req.user.id, month, year]
    );
    
    const ridesResult = await pool.query(
      `SELECT r.*, u.name as employee_name
       FROM rides r
       JOIN users u ON u.id = r.passenger_id
       WHERE r.company_id = (SELECT company_id FROM users WHERE id = $1)
         AND r.is_business_ride = true
         AND r.status = 'completed'
         AND EXTRACT(MONTH FROM r.completed_at) = $2
         AND EXTRACT(YEAR FROM r.completed_at) = $3
       ORDER BY r.completed_at DESC`,
      [req.user.id, month, year]
    );
    
    res.json({
      summary: result.rows[0],
      rides: ridesResult.rows,
      invoicePeriod: `${month}/${year}`
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/employees', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.created_at,
              (SELECT COUNT(*) FROM rides WHERE passenger_id = u.id AND is_business_ride = true) as ride_count
       FROM users u
       WHERE u.company_id = (SELECT company_id FROM users WHERE id = $1)
       ORDER BY u.created_at DESC`,
      [req.user.id]
    );
    
    res.json({ employees: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/policy', authMiddleware, async (req, res) => {
  try {
    const { maxFarePerRide, maxRidesPerDay, allowedVehicleTypes, allowedTimeStart, allowedTimeEnd } = req.body;
    
    await pool.query(
      `UPDATE companies SET 
       policy = $1,
       updated_at = NOW()
       WHERE id = (SELECT company_id FROM users WHERE id = $2)`,
      [JSON.stringify({
        maxFarePerRide,
        maxRidesPerDay,
        allowedVehicleTypes,
        allowedTimeStart,
        allowedTimeEnd
      }), req.user.id]
    );
    
    res.json({ message: 'Policy updated successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

module.exports = router;
