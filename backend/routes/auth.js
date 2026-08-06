const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { generateToken, generateOTP, formatPhoneNumber } = require('../utils/helpers');

const otpStore = new Map();

router.post('/send-otp', async (req, res) => {
  try {
    const { phone } = req.body;
    const formattedPhone = formatPhoneNumber(phone);
    
    if (formattedPhone.length < 10) {
      return res.status(400).json({ message: 'Invalid phone number.' });
    }

    const otp = generateOTP();
    otpStore.set(formattedPhone, {
      otp,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0
    });

    console.log(`📱 OTP for ${formattedPhone}: ${otp}`);
    
    res.json({ 
      message: 'OTP sent successfully.',
      phone: formattedPhone,
      debugOtp: process.env.NODE_ENV === 'development' ? otp : undefined
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp, name, email, role, accountType } = req.body;
    const formattedPhone = formatPhoneNumber(phone);
    
    const storedData = otpStore.get(formattedPhone);
    
    if (!storedData) {
      return res.status(400).json({ message: 'OTP not found. Please request a new one.' });
    }
    
    if (Date.now() > storedData.expiresAt) {
      otpStore.delete(formattedPhone);
      return res.status(400).json({ message: 'OTP expired. Please request a new one.' });
    }
    
    if (storedData.otp !== otp) {
      storedData.attempts += 1;
      if (storedData.attempts >= 3) {
        otpStore.delete(formattedPhone);
        return res.status(400).json({ message: 'Too many failed attempts. Please request a new OTP.' });
      }
      return res.status(400).json({ message: 'Invalid OTP.' });
    }

    otpStore.delete(formattedPhone);

    let userResult = await pool.query('SELECT * FROM users WHERE phone = $1', [formattedPhone]);
    let user;
    let isNewUser = false;

    if (userResult.rows.length === 0) {
      isNewUser = true;
      const userId = require('uuid').v4();
      
      userResult = await pool.query(
        `INSERT INTO users (id, phone, name, email, role, account_type, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING *`,
        [userId, formattedPhone, name || null, email || null, role || 'passenger', accountType || 'commoner']
      );
      user = userResult.rows[0];

      if (role === 'driver') {
        await pool.query(
          `INSERT INTO drivers (user_id, status, is_online, created_at)
           VALUES ($1, 'pending', false, NOW())`,
          [userId]
        );
      }
    } else {
      user = userResult.rows[0];
      
      if (name && !user.name) {
        await pool.query('UPDATE users SET name = $1 WHERE id = $2', [name, user.id]);
        user.name = name;
      }
    }

    const token = generateToken(user.id);

    res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        role: user.role,
        accountType: user.account_type,
        isNewUser
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error.', error: error.message });
  }
});

module.exports = router;
