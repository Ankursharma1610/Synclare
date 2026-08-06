# Synclare Admin Dashboard

React-based admin dashboard for managing the Synclare platform.

## Features

- **Dashboard**: Overview statistics and charts
- **User Management**: View and manage users
- **Driver Management**: Approve/reject drivers
- **Ride Monitoring**: Track all rides
- **Corporate Management**: Manage company accounts
- **Analytics**: Revenue and usage reports

## Setup

```bash
npm install
npm start
```

## Project Structure

```
src/
├── components/       # Reusable components
│   ├── Header.js
│   └── Sidebar.js
├── pages/           # Page components
│   ├── Dashboard.js
│   ├── Users.js
│   ├── Drivers.js
│   ├── Rides.js
│   ├── Companies.js
│   └── Analytics.js
├── services/        # API services
└── App.js          # Main application
```

## Configuration

Update `src/services/api.js` with your backend URL:
```javascript
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
```

## Available Scripts

- `npm start` - Start development server
- `npm run build` - Build for production
- `npm test` - Run tests

## Admin Login

Default admin credentials (for development):
- Email: admin@synclare.com
- Password: admin123

## Features by Page

### Dashboard
- Total users, drivers, rides statistics
- Today's revenue and rides
- Recent rides list
- Revenue chart

### Users
- List all users
- Filter by role and status
- Activate/deactivate users
- View user details

### Drivers
- List all drivers
- Approve pending drivers
- View driver details and documents
- Monitor driver status

### Rides
- List all rides
- Filter by status
- View ride details
- Track ongoing rides

### Companies
- List corporate accounts
- Approve company registrations
- View company details
- Monitor business rides

### Analytics
- Revenue trends
- Vehicle type distribution
- Top drivers
- Custom date range filtering

## Deployment

```bash
npm run build
```

Deploy the `build` folder to your hosting provider (Netlify, Vercel, AWS, etc.)

## Tech Stack

- React 18+
- Material-UI (MUI)
- React Router
- Recharts
- Axios
- React Toastify
