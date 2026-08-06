const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

const comparePassword = async (password, hashedPassword) => {
  return bcrypt.compare(password, hashedPassword);
};

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const formatPhoneNumber = (phone) => {
  return phone.replace(/\D/g, '');
};

const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
           Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
           Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

const calculateFare = (distanceKm, durationMin, vehicleType, surgeMultiplier = 1) => {
  const baseFares = {
    bike: { base: 20, perKm: 8, perMin: 1 },
    auto: { base: 30, perKm: 12, perMin: 1.5 },
    cab: { base: 50, perKm: 18, perMin: 2 },
    premium: { base: 80, perKm: 25, perMin: 3 }
  };

  const rates = baseFares[vehicleType] || baseFares.cab;
  const fare = (rates.base + (distanceKm * rates.perKm) + (durationMin * rates.perMin)) * surgeMultiplier;
  return Math.round(fare);
};

module.exports = {
  generateToken,
  hashPassword,
  comparePassword,
  generateOTP,
  formatPhoneNumber,
  calculateDistance,
  calculateFare
};
