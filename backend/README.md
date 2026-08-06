# Synclare Backend API

Node.js + Express backend API for the Synclare ride-sharing platform.

## Features

- **RESTful API**: Comprehensive endpoints
- **Real-time**: WebSocket support for live tracking
- **Secure**: JWT authentication and authorization
- **Scalable**: PostgreSQL database
- **Payment Ready**: Integrated with Razorpay and Stripe

## Quick Start

```bash
npm install
cp .env.example .env
# Edit .env with your configuration
npm run migrate
npm run dev
```

## Project Structure

```
├── config/          # Configuration files
├── middleware/      # Express middleware
├── models/          # Data models
├── routes/          # API routes
├── services/        # Business logic
├── socket/          # WebSocket handlers
├── scripts/         # Database scripts
└── utils/           # Helper functions
```

## Database Setup

```bash
# Create database
createdb synclare

# Run migrations
npm run migrate

# Seed data (optional)
npm run seed
```

## API Documentation

### Authentication
- `POST /api/auth/send-otp` - Send OTP
- `POST /api/auth/verify-otp` - Verify OTP

### Users
- `GET /api/users/profile` - Get profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/switch-role` - Switch role

### Rides
- `POST /api/rides/book` - Book ride
- `GET /api/rides/status/:id` - Get status
- `POST /api/rides/cancel` - Cancel ride

### Drivers
- `POST /api/drivers/go-online` - Go online
- `POST /api/drivers/accept-ride` - Accept ride
- `GET /api/drivers/earnings` - Get earnings

### Admin
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/users` - List users
- `GET /api/admin/rides` - List rides

## WebSocket Events

### Client to Server
- `authenticate` - Authenticate connection
- `update_location` - Update driver location
- `join_ride` - Join ride room
- `accept_ride` - Driver accepts ride

### Server to Client
- `new_ride_request` - New ride available
- `ride_accepted` - Driver assigned
- `ride_started` - Ride started
- `ride_completed` - Ride completed
- `location_update` - Location update

## Environment Variables

```
PORT=5000
DATABASE_URL=postgresql://...
JWT_SECRET=...
RAZORPAY_KEY_ID=...
STRIPE_SECRET_KEY=...
GOOGLE_MAPS_API_KEY=...
```

## Testing

```bash
npm test
```

## Deployment

```bash
npm start
```

Or use PM2:
```bash
pm2 start server.js --name synclare-api
```
