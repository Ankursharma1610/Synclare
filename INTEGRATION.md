# Synclare Platform - Integration Guide

## Quick Start

### Option 1: Automated Installation (Recommended)

**Windows:**
```bash
install.bat
```

**Mac/Linux:**
```bash
chmod +x install.sh
./install.sh
```

### Option 2: Manual Installation

```bash
# Install all dependencies
npm run install:all

# Setup database
cd backend
cp .env.example .env
npm run migrate

# Start development servers
npm run dev
```

## Running the Platform

### Development Mode

```bash
# Start Backend + Admin Dashboard
npm run dev

# Or individually:
npm run dev:backend    # Backend only - http://localhost:5000
npm run dev:admin      # Admin Dashboard - http://localhost:3000
npm run dev:mobile     # Mobile App (Expo)
```

### Production Mode (Docker)

```bash
# Start all services
npm run start:all

# Stop all services
npm run stop:all
```

## Access Points

| Component | URL | Credentials |
|-----------|-----|-------------|
| Backend API | http://localhost:5000 | - |
| Admin Dashboard | http://localhost:3000 | admin@synclare.com / admin123 |
| Mobile App | Expo Dev Tools | - |
| API Docs | http://localhost:5000/health | - |

## Component Integration

### Backend → Admin Dashboard
- Admin Dashboard calls Backend API at `REACT_APP_API_URL`
- JWT tokens stored in localStorage
- Real-time updates via REST API polling

### Backend → Mobile App
- Mobile app connects to Backend API
- Socket.io for real-time location tracking
- JWT authentication for secure endpoints

### Database → Backend
- PostgreSQL database
- Connection via environment variables
- Automatic migrations on startup

## Testing Integration

1. **Start Backend:**
   ```bash
   cd backend && npm run dev
   ```

2. **Test API:**
   ```bash
   curl http://localhost:5000/health
   ```

3. **Start Admin:**
   ```bash
   cd admin-dashboard && npm start
   ```

4. **Login to Admin:**
   - URL: http://localhost:3000
   - Email: admin@synclare.com
   - Password: admin123

5. **Start Mobile App:**
   ```bash
   cd mobile-app && npm start
   ```

## Environment Variables

All components read from `.env` files:

- **Backend:** `backend/.env`
- **Admin:** `admin-dashboard/.env` (create from .env.example)
- **Mobile:** Uses `app.json` or `.env` (Expo)

## Troubleshooting

### Port Conflicts
- Backend: Change `PORT` in `backend/.env`
- Admin: Change in `admin-dashboard/package.json` scripts

### Database Connection
- Ensure PostgreSQL is running
- Check credentials in `backend/.env`
- Run `npm run migrate` in backend folder

### CORS Issues
- Backend CORS is configured for `localhost:3000`
- Update `server.js` if using different ports

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Mobile App    │     │  Admin Dashboard│     │   Backend API   │
│   (React Native)│     │     (React)     │     │  (Node/Express) │
│                 │     │                 │     │                 │
│  • Passenger    │     │  • Dashboard    │     │  • REST API     │
│  • Driver       │     │  • Users        │     │  • WebSocket    │
│  • Corporate    │────▶│  • Rides        │────▶│  • Auth         │
│  • Tracking     │     │  • Analytics    │     │  • Payments     │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                                                         │
                                                         ▼
                                                ┌─────────────────┐
                                                │   PostgreSQL    │
                                                │    Database     │
                                                └─────────────────┘
```

## Production Deployment

### Using Docker Compose

```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Deployment

1. Deploy Backend to server (AWS, Heroku, etc.)
2. Update `REACT_APP_API_URL` in Admin Dashboard
3. Build Admin Dashboard: `npm run build`
4. Deploy build folder to static hosting
5. Update API URL in Mobile App
6. Build Mobile App for stores

## API Endpoints

### Authentication
- `POST /api/auth/send-otp` - Send OTP to phone
- `POST /api/auth/verify-otp` - Verify OTP and login

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/switch-role` - Switch between passenger/driver

### Rides
- `POST /api/rides/book` - Book a ride
- `GET /api/rides/status/:id` - Get ride status
- `POST /api/rides/cancel` - Cancel ride

### Drivers
- `POST /api/drivers/go-online` - Go online
- `POST /api/drivers/accept-ride` - Accept ride
- `GET /api/drivers/earnings` - Get earnings

### Admin
- `POST /api/admin/login` - Admin login
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/users` - List users
- `GET /api/admin/rides` - List rides

## Support

For issues or questions:
1. Check troubleshooting section above
2. Review component-specific README files
3. Check logs: `docker-compose logs -f [service]`
