const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const GURUGRAM_ZONES = [
  { id: 'z1', name: 'Cyber City / Cyber Hub', lat: 28.4947, lng: 77.0883, radius: 2.0, type: 'corporate', surgeMultiplier: 1.2 },
  { id: 'z2', name: 'Golf Course Road', lat: 28.4485, lng: 77.0945, radius: 3.0, type: 'residential_premium', surgeMultiplier: 1.1 },
  { id: 'z3', name: 'MG Road / Mall Mile', lat: 28.4799, lng: 77.0801, radius: 1.5, type: 'commercial', surgeMultiplier: 1.0 },
  { id: 'z4', name: 'Sohna Road / Subhash Chowk', lat: 28.4230, lng: 77.0396, radius: 4.0, type: 'mixed', surgeMultiplier: 1.0 },
  { id: 'z5', name: 'Udyog Vihar', lat: 28.5034, lng: 77.0818, radius: 2.5, type: 'industrial_tech', surgeMultiplier: 1.3 }
];

const METRO_STATIONS = [
  { id: 'm1', name: 'Millennium City Centre (Huda City Centre)', line: 'Yellow Line', lat: 28.4595, lng: 77.0725 },
  { id: 'm2', name: 'IFFCO Chowk', line: 'Yellow Line', lat: 28.4722, lng: 77.0725 },
  { id: 'm3', name: 'MG Road Metro Station', line: 'Yellow Line', lat: 28.4799, lng: 77.0801 },
  { id: 'm4', name: 'Sikanderpur', line: 'Yellow Line / Rapid Metro', lat: 28.4819, lng: 77.0924 },
  { id: 'm5', name: 'Cyber City Rapid Metro', line: 'Rapid Metro', lat: 28.4947, lng: 77.0883 }
];

const CORPORATE_LOCATIONS = [
  { id: 'c1', name: 'DLF Cyber City Building 10', company: 'Multi-tenant', lat: 28.4947, lng: 77.0883 },
  { id: 'c2', name: 'Horizon Center', company: 'Corporate Hub', lat: 28.4485, lng: 77.0945 },
  { id: 'c3', name: 'Unitech Cyber Park', company: 'IT Park', lat: 28.4442, lng: 77.0543 }
];

let savedLocationsStore = [];
let scheduledRidesStore = [];

router.get('/zones', (req, res) => {
  res.json({ zones: GURUGRAM_ZONES });
});

router.get('/hotspots', (req, res) => {
  res.json({ hotspots: GURUGRAM_ZONES });
});

router.get('/metro-stations', (req, res) => {
  res.json({ metroStations: METRO_STATIONS });
});

router.get('/corporate-locations', (req, res) => {
  res.json({ corporateLocations: CORPORATE_LOCATIONS });
});

router.get('/suggestions', (req, res) => {
  res.json({
    suggestions: [
      ...METRO_STATIONS.map(m => ({ label: m.name, address: `${m.name}, Gurugram`, lat: m.lat, lng: m.lng })),
      ...CORPORATE_LOCATIONS.map(c => ({ label: c.name, address: `${c.name}, Gurugram`, lat: c.lat, lng: c.lng }))
    ]
  });
});

router.get('/saved-locations', authMiddleware, (req, res) => {
  const userLocs = savedLocationsStore.filter(l => l.userId === req.user.id);
  res.json({ savedLocations: userLocs });
});

router.post('/saved-locations', authMiddleware, (req, res) => {
  const { label, name, lat, lng, address } = req.body;
  const newLoc = {
    id: uuidv4(),
    userId: req.user.id,
    label,
    name,
    lat,
    lng,
    address,
    createdAt: new Date().toISOString()
  };
  savedLocationsStore.push(newLoc);
  res.json({ message: 'Location saved.', location: newLoc });
});

router.delete('/saved-locations/:id', authMiddleware, (req, res) => {
  savedLocationsStore = savedLocationsStore.filter(l => l.id !== req.params.id);
  res.json({ message: 'Location deleted.' });
});

router.get('/schedule', authMiddleware, (req, res) => {
  const userSchedules = scheduledRidesStore.filter(s => s.userId === req.user.id);
  res.json({ scheduledRides: userSchedules });
});

router.post('/schedule', authMiddleware, (req, res) => {
  const newSchedule = {
    id: uuidv4(),
    userId: req.user.id,
    ...req.body,
    active: true,
    createdAt: new Date().toISOString()
  };
  scheduledRidesStore.push(newSchedule);
  res.json({ message: 'Ride scheduled successfully.', schedule: newSchedule });
});

router.post('/schedule/:id/toggle', authMiddleware, (req, res) => {
  const sched = scheduledRidesStore.find(s => s.id === req.params.id && s.userId === req.user.id);
  if (sched) {
    sched.active = !sched.active;
  }
  res.json({ message: 'Schedule toggled.', schedule: sched });
});

router.delete('/schedule/:id', authMiddleware, (req, res) => {
  scheduledRidesStore = scheduledRidesStore.filter(s => s.id !== req.params.id);
  res.json({ message: 'Scheduled ride removed.' });
});

module.exports = router;
