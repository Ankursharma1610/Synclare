# Synclare - Ride Sharing Platform

A comprehensive, production-ready ride-sharing platform inspired by Uber and Ola Cabs, featuring unified passenger and driver functionality with corporate ride management.

## 🚀 Features

### Mobile App (React Native)
- **Unified User Experience**: Single app for both passengers and drivers
- **Role Switching**: Seamlessly switch between Passenger and Driver modes
- **Multiple Account Types**: Commoner and Corporate accounts
- **OTP Authentication**: Secure phone-based login
- **Real-time Tracking**: Live ride tracking with Socket.io
- **Multiple Vehicle Options**: Bike, Auto, Cab, and Premium
- **In-app Chat & Calls**: Communication between riders and drivers
- **Corporate Features**: Business rides, company billing, monthly invoices
- **Wallet System**: Add and pay via digital wallet
- **Ride History**: Complete trip history and receipts

### Backend (Node.js + Express)
- **RESTful API**: Comprehensive endpoints for all features
- **Real-time Communication**: WebSocket support with Socket.io
- **Database**: PostgreSQL with optimized schema
- **Authentication**: JWT-based secure authentication
- **Payment Integration**: Razorpay and Stripe support
- **Location Services**: GPS tracking and route optimization
- **Fare Calculation**: Dynamic pricing with surge support

### Admin Dashboard (React)
- **Dashboard**: Real-time statistics and analytics
- **User Management**: Manage passengers and drivers
- **Driver Approval**: Review and approve driver applications
- **Corporate Management**: Manage company accounts
- **Ride Monitoring**: Track all rides in real-time
- **Analytics**: Revenue reports and usage statistics
- **Data Visualization**: Charts and graphs for insights

## 🏗️ Architecture

```
synclare/
├── backend/           # Node.js + Express API
│   ├── config/       # Database configuration
│   ├── middleware/   # Authentication & validation
│   ├── models/       # Data models
│   ├── routes/       # API routes
│   ├── services/     # Business logic
│   ├── socket/       # WebSocket handlers
│   └── scripts/      # Database migrations
├── mobile-app/       # React Native Application
│   ├── src/
│   │   ├── screens/  # UI screens
│   │   ├── components/ # Reusable components
│   │   ├── navigation/ # Navigation setup
│   │   ├── context/  # State management
│   │   └── services/ # API integration
└── admin-dashboard/  # React Web Admin Panel
    ├── src/
    │   ├── components/ # UI components
    │   ├── pages/     # Page components
    │   └── services/  # API services
```

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 14+
- **Real-time**: Socket.io
- **Authentication**: JWT
- **Payments**: Razorpay, Stripe
- **Maps**: Google Maps API

### Mobile App
- **Framework**: React Native 0.72+
- **Navigation**: React Navigation
- **Maps**: React Native Maps
- **State Management**: React Context
- **UI Components**: React Native Paper
- **HTTP Client**: Axios

### Admin Dashboard
- **Framework**: React 18+
- **UI Library**: Material-UI (MUI)
- **Charts**: Recharts
- **HTTP Client**: Axios
- **Date Handling**: date-fns

## 📋 Prerequisites

- Node.js 18+ and npm/yarn
- PostgreSQL 14+
- Google Maps API Key
- Firebase account (for OTP - optional)
- Twilio account (for SMS - optional)
- Razorpay/Stripe account (for payments)

## 🚀 Getting Started

### 1. Clone and Setup

```bash
git clone <repository-url>
cd synclare
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your configuration
npm install
npm run migrate
npm run dev
```

### 3. Mobile App Setup

```bash
cd mobile-app
npm install
npx expo start
```

### 4. Admin Dashboard Setup

```bash
cd admin-dashboard
npm install
npm start
```

## ⚙️ Environment Variables

### Backend (.env)
```
PORT=5000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/synclare
DB_HOST=localhost
DB_PORT=5432
DB_NAME=synclare
DB_USER=username
DB_PASSWORD=password

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRE=7d

# Firebase (Optional)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-client-email

# Twilio (Optional)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=your-phone-number

# Payments
RAZORPAY_KEY_ID=your-key-id
RAZORPAY_KEY_SECRET=your-key-secret
STRIPE_SECRET_KEY=your-secret-key

# Maps
GOOGLE_MAPS_API_KEY=your-api-key
```

## 📱 App Flow

1. **Authentication**: User enters phone number → receives OTP → verifies
2. **Onboarding**: New users complete profile, select role and account type
3. **Home Screen**: 
   - Passengers: Book rides, view map, select vehicle type
   - Drivers: Toggle online/offline, accept ride requests
4. **Booking**: Select pickup/drop locations → view fare estimate → confirm booking
5. **Ride Tracking**: Real-time driver location, chat, call functionality
6. **Payment**: Multiple payment options including wallet, UPI, card, cash
7. **Corporate**: Business rides automatically billed to company account

## 🔐 Security Features

- JWT-based authentication
- Role-based access control
- OTP verification
- Secure API endpoints
- Input validation
- Rate limiting
- SQL injection prevention

## 📊 Database Schema

### Core Tables
- **users**: User accounts with role and account type
- **drivers**: Driver profiles with vehicle details
- **rides**: Ride requests and tracking
- **payments**: Payment transactions
- **companies**: Corporate accounts
- **wallets**: User wallet balances

See `backend/scripts/migrate.js` for complete schema.

## 🎯 API Endpoints

### Authentication
- `POST /api/auth/send-otp` - Send OTP to phone
- `POST /api/auth/verify-otp` - Verify OTP and login

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/switch-role` - Switch between passenger/driver

### Rides
- `POST /api/rides/estimate` - Get fare estimate
- `POST /api/rides/book` - Book a ride
- `GET /api/rides/status/:id` - Get ride status
- `POST /api/rides/cancel` - Cancel ride

### Drivers
- `POST /api/drivers/go-online` - Go online
- `POST /api/drivers/go-offline` - Go offline
- `POST /api/drivers/accept-ride` - Accept ride request
- `GET /api/drivers/earnings` - Get earnings

### Corporate
- `POST /api/corporate/register` - Register company
- `GET /api/corporate/rides` - Get company rides
- `GET /api/corporate/invoice` - Get monthly invoice

### Admin
- `GET /api/admin/dashboard` - Dashboard statistics
- `GET /api/admin/users` - List users
- `GET /api/admin/drivers` - List drivers
- `GET /api/admin/rides` - List rides
- `GET /api/admin/analytics` - Analytics data

## 🚀 Deployment

### Backend
```bash
cd backend
npm start
```

### Mobile App
```bash
cd mobile-app
expo build:android
expo build:ios
```

### Admin Dashboard
```bash
cd admin-dashboard
npm run build
# Deploy build folder to hosting
```

## 📝 License

MIT License - see LICENSE file for details

## 🤝 Contributing

Contributions are welcome! Please read the contributing guidelines before submitting PRs.

## 📧 Support

For support, email support@synclare.com or join our Slack channel.

---

**Built with ❤️ by the Synclare Team**
