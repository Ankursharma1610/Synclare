const { Pool } = require('pg');
require('dotenv').config();

const realPool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'synclare',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

let isPgAvailable = null;

// Initial mock dataset for fallback when Postgres is not running locally
const mockDb = {
  users: [
    {
      id: 'admin-user-id',
      phone: '9999999999',
      name: 'Admin User',
      email: 'admin@synclare.com',
      role: 'admin',
      account_type: 'commoner',
      company_id: null,
      profile_image: null,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'user-p1',
      phone: '9876543210',
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      role: 'passenger',
      account_type: 'corporate',
      company_id: 'comp-1',
      profile_image: null,
      is_active: true,
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 'user-d1',
      phone: '9811122233',
      name: 'Rajesh Kumar',
      email: 'rajesh@example.com',
      role: 'driver',
      account_type: 'commoner',
      company_id: null,
      profile_image: null,
      is_active: true,
      created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  drivers: [
    {
      id: 'driver-1',
      user_id: 'user-d1',
      vehicle_type: 'cab',
      vehicle_number: 'HR 26 DQ 5544',
      status: 'active',
      is_online: true,
      current_lat: 28.4595,
      current_lng: 77.0266,
      rating: '4.9',
      total_trips: 156,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ],
  driver_vehicles: [
    {
      id: 'veh-1',
      driver_id: 'user-d1',
      vehicle_type: 'cab',
      vehicle_number: 'HR 26 DQ 5544',
      vehicle_model: 'Maruti Swift Dzire',
      vehicle_color: 'White',
      year: 2022,
      is_active: true,
      created_at: new Date().toISOString()
    }
  ],
  companies: [
    {
      id: 'comp-1',
      name: 'CyberTech Innovations',
      domain: 'cybertech.com',
      address: 'DLF Cyber City, Phase 2, Gurugram',
      contact_email: 'contact@cybertech.com',
      contact_phone: '+91 124 456 7890',
      status: 'active',
      created_at: new Date(Date.now() - 86400000 * 30).toISOString()
    },
    {
      id: 'comp-2',
      name: 'NexGen Mobility',
      domain: 'nexgen.io',
      address: 'Golf Course Road, Sector 54, Gurugram',
      contact_email: 'admin@nexgen.io',
      contact_phone: '+91 124 987 6543',
      status: 'pending',
      created_at: new Date(Date.now() - 86400000 * 2).toISOString()
    }
  ],
  rides: [
    {
      id: 'ride-1',
      passenger_id: 'user-p1',
      driver_id: 'user-d1',
      company_id: 'comp-1',
      pickup_lat: 28.4595,
      pickup_lng: 77.0266,
      drop_lat: 28.5000,
      drop_lng: 77.0800,
      pickup_address: 'Cyber Hub, Sector 24, Gurugram',
      drop_address: 'IGI Airport Terminal 3, New Delhi',
      vehicle_type: 'cab',
      estimated_fare: 450.00,
      final_fare: 450.00,
      status: 'completed',
      payment_status: 'paid',
      is_business_ride: true,
      created_at: new Date(Date.now() - 3600000 * 4).toISOString()
    },
    {
      id: 'ride-2',
      passenger_id: 'user-p1',
      driver_id: 'user-d1',
      company_id: null,
      pickup_lat: 28.4500,
      pickup_lng: 77.0300,
      drop_lat: 28.4700,
      drop_lng: 77.0500,
      pickup_address: 'MG Road Metro Station',
      drop_address: 'Galleria Market, Sector 28',
      vehicle_type: 'auto',
      estimated_fare: 95.00,
      final_fare: 95.00,
      status: 'completed',
      payment_status: 'paid',
      is_business_ride: false,
      created_at: new Date(Date.now() - 3600000 * 24).toISOString()
    }
  ],
  payments: [
    {
      id: 'pay-1',
      ride_id: 'ride-1',
      user_id: 'user-p1',
      amount: 450.00,
      method: 'corporate',
      status: 'completed',
      created_at: new Date().toISOString()
    }
  ],
  user_locations: [],
  saved_locations: [],
  scheduled_rides: []
};

async function executeMockQuery(text, params = []) {
  const sql = text.trim().toLowerCase();
  
  if (sql.includes('select count(*)')) {
    if (sql.includes('from users')) {
      return { rows: [{ total: mockDb.users.length }] };
    }
    if (sql.includes('from drivers')) {
      return { rows: [{ total: mockDb.drivers.length }] };
    }
    if (sql.includes('from rides')) {
      return { rows: [{ total: mockDb.rides.length, revenue: mockDb.rides.reduce((acc, r) => acc + (r.final_fare || 0), 0) }] };
    }
    if (sql.includes('from companies')) {
      return { rows: [{ total: mockDb.companies.length }] };
    }
  }

  if (sql.includes('from users')) {
    if (params.length > 0 && typeof params[0] === 'string' && params[0].includes('@')) {
      const u = mockDb.users.find(x => x.email === params[0]);
      return { rows: u ? [u] : [] };
    }
    if (params.length > 0 && typeof params[0] === 'string' && params[0].length >= 10 && !params[0].includes('-')) {
      const u = mockDb.users.find(x => x.phone === params[0]);
      return { rows: u ? [u] : [] };
    }
    if (params.length > 0) {
      const u = mockDb.users.find(x => x.id === params[0]);
      if (u) {
        const d = mockDb.drivers.find(x => x.user_id === u.id) || {};
        const c = mockDb.companies.find(x => x.id === u.company_id) || {};
        return { rows: [{ ...u, vehicle_type: d.vehicle_type, vehicle_number: d.vehicle_number, driver_status: d.status, is_online: d.is_online, driver_rating: d.rating, total_trips: d.total_trips, company_name: c.name, company_domain: c.domain }] };
      }
    }
    return { rows: mockDb.users.map(u => ({ ...u, company_name: (mockDb.companies.find(c => c.id === u.company_id) || {}).name })) };
  }

  if (sql.includes('from drivers')) {
    return {
      rows: mockDb.drivers.map(d => {
        const u = mockDb.users.find(x => x.id === d.user_id) || {};
        const v = mockDb.driver_vehicles.find(x => x.driver_id === d.user_id) || {};
        return { ...d, name: u.name || 'Driver', phone: u.phone, email: u.email, vehicle_type: v.vehicle_type || d.vehicle_type, vehicle_number: v.vehicle_number || d.vehicle_number, vehicle_model: v.vehicle_model };
      })
    };
  }

  if (sql.includes('from rides')) {
    if (params.length > 0 && sql.includes('where r.id = $1')) {
      const r = mockDb.rides.find(x => x.id === params[0]);
      if (r) {
        const p = mockDb.users.find(x => x.id === r.passenger_id) || {};
        const d = mockDb.users.find(x => x.id === r.driver_id) || {};
        const v = mockDb.driver_vehicles.find(x => x.driver_id === r.driver_id) || {};
        return { rows: [{ ...r, passenger_name: p.name, passenger_phone: p.phone, driver_name: d.name, driver_phone: d.phone, vehicle_type: r.vehicle_type || v.vehicle_type, vehicle_number: v.vehicle_number, vehicle_model: v.vehicle_model }] };
      }
      return { rows: [] };
    }
    return {
      rows: mockDb.rides.map(r => {
        const p = mockDb.users.find(x => x.id === r.passenger_id) || {};
        const d = mockDb.users.find(x => x.id === r.driver_id) || {};
        return { ...r, passenger_name: p.name || 'Passenger', driver_name: d.name || 'Driver', payment_status: r.payment_status || 'paid' };
      })
    };
  }

  if (sql.includes('from companies')) {
    return {
      rows: mockDb.companies.map(c => ({
        ...c,
        employee_count: mockDb.users.filter(u => u.company_id === c.id).length,
        total_rides: mockDb.rides.filter(r => r.company_id === c.id).length
      }))
    };
  }

  if (sql.includes('insert into users')) {
    const newUser = {
      id: params[0],
      phone: params[1],
      name: params[2],
      email: params[3],
      role: params[4] || 'passenger',
      account_type: params[5] || 'commoner',
      company_id: null,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    mockDb.users.push(newUser);
    return { rows: [newUser] };
  }

  if (sql.includes('insert into rides')) {
    const newRide = {
      id: params[0],
      passenger_id: params[1],
      pickup_lat: params[2],
      pickup_lng: params[3],
      drop_lat: params[4],
      drop_lng: params[5],
      pickup_address: params[6],
      drop_address: params[7],
      vehicle_type: params[8],
      estimated_fare: params[9],
      estimated_distance: params[10],
      estimated_duration: params[11],
      status: 'searching',
      is_business_ride: params[12] || false,
      company_id: params[13] || null,
      created_at: new Date().toISOString()
    };
    mockDb.rides.push(newRide);
    return { rows: [newRide] };
  }

  if (sql.includes('update users')) {
    const u = mockDb.users.find(x => x.id === params[params.length - 1]);
    if (u) {
      if (sql.includes('is_active')) u.is_active = params[0];
      if (sql.includes('name')) u.name = params[0] || u.name;
    }
    return { rows: u ? [u] : [] };
  }

  if (sql.includes('update drivers')) {
    const d = mockDb.drivers.find(x => x.user_id === params[params.length - 1]);
    if (d) {
      if (sql.includes('status')) d.status = params[0];
      if (sql.includes('is_online')) d.is_online = params[0];
    }
    return { rows: d ? [d] : [] };
  }

  if (sql.includes('update companies')) {
    const c = mockDb.companies.find(x => x.id === params[params.length - 1]);
    if (c) c.status = 'active';
    return { rows: c ? [c] : [] };
  }

  return { rows: [] };
}

const poolProxy = {
  query: async (text, params) => {
    if (isPgAvailable === false) {
      return executeMockQuery(text, params);
    }
    try {
      const res = await realPool.query(text, params);
      isPgAvailable = true;
      return res;
    } catch (err) {
      if (isPgAvailable === null) {
        console.log('ℹ️ PostgreSQL not active on localhost:5432 - using in-memory dataset adapter.');
      }
      isPgAvailable = false;
      return executeMockQuery(text, params);
    }
  },
  connect: async () => {
    if (isPgAvailable === false) {
      return {
        query: (text, params) => executeMockQuery(text, params),
        release: () => {}
      };
    }
    try {
      const client = await realPool.connect();
      isPgAvailable = true;
      return client;
    } catch (err) {
      isPgAvailable = false;
      return {
        query: (text, params) => executeMockQuery(text, params),
        release: () => {}
      };
    }
  },
  on: (event, handler) => {
    realPool.on(event, handler);
  }
};

module.exports = poolProxy;

