const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

router.post('/create-order', authMiddleware, async (req, res) => {
  try {
    const { rideId, amount, method } = req.body;
    
    const orderId = uuidv4();
    
    await pool.query(
      `INSERT INTO payments (id, ride_id, amount, method, status, created_at)
       VALUES ($1, $2, $3, $4, 'pending', NOW())`,
      [orderId, rideId, amount, method]
    );
    
    if (method === 'wallet') {
      const walletResult = await pool.query(
        'SELECT balance FROM wallets WHERE user_id = $1',
        [req.user.id]
      );
      
      const balance = walletResult.rows[0]?.balance || 0;
      
      if (balance < amount) {
        await pool.query(
          'UPDATE payments SET status = $1, updated_at = NOW() WHERE id = $2',
          ['failed', orderId]
        );
        return res.status(400).json({ message: 'Insufficient wallet balance.' });
      }
      
      await pool.query(
        'UPDATE wallets SET balance = balance - $1, updated_at = NOW() WHERE user_id = $2',
        [amount, req.user.id]
      );
      
      await pool.query(
        `UPDATE payments SET status = 'completed', completed_at = NOW(), updated_at = NOW() 
         WHERE id = $1`,
        [orderId]
      );
      
      await pool.query(
        `UPDATE rides SET payment_status = 'paid', updated_at = NOW() WHERE id = $1`,
        [rideId]
      );
      
      return res.json({ message: 'Payment successful.', orderId, status: 'completed' });
    }
    
    res.json({ 
      message: 'Payment order created.',
      orderId,
      amount,
      method,
      key: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/verify', authMiddleware, async (req, res) => {
  try {
    const { orderId, paymentId, signature, rideId } = req.body;
    
    await pool.query(
      `UPDATE payments SET 
       status = 'completed', 
       payment_id = $1,
       signature = $2,
       completed_at = NOW(),
       updated_at = NOW()
       WHERE id = $3`,
      [paymentId, signature, orderId]
    );
    
    await pool.query(
      `UPDATE rides SET payment_status = 'paid', updated_at = NOW() WHERE id = $1`,
      [rideId]
    );
    
    res.json({ message: 'Payment verified successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/wallet', authMiddleware, async (req, res) => {
  try {
    const walletResult = await pool.query(
      'SELECT balance FROM wallets WHERE user_id = $1',
      [req.user.id]
    );
    
    const transactionsResult = await pool.query(
      `SELECT * FROM wallet_transactions 
       WHERE user_id = $1 
       ORDER BY created_at DESC 
       LIMIT 20`,
      [req.user.id]
    );
    
    res.json({
      balance: walletResult.rows[0]?.balance || 0,
      transactions: transactionsResult.rows
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/wallet/add', authMiddleware, async (req, res) => {
  try {
    const { amount } = req.body;
    
    const walletResult = await pool.query(
      `INSERT INTO wallets (user_id, balance, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (user_id) 
       DO UPDATE SET balance = wallets.balance + $2, updated_at = NOW()
       RETURNING balance`,
      [req.user.id, amount]
    );
    
    await pool.query(
      `INSERT INTO wallet_transactions (user_id, type, amount, description, created_at)
       VALUES ($1, 'credit', $2, 'Added to wallet', NOW())`,
      [req.user.id, amount]
    );
    
    res.json({ 
      message: 'Amount added to wallet.',
      balance: walletResult.rows[0].balance
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.get('/history', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, r.pickup_address, r.drop_address
       FROM payments p
       JOIN rides r ON r.id = p.ride_id
       WHERE p.user_id = $1 OR r.passenger_id = $1
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    
    res.json({ payments: result.rows });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

module.exports = router;
