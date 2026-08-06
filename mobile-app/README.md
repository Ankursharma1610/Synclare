# Synclare Mobile App

React Native mobile application for the Synclare ride-sharing platform.

## Features

- **Cross-Platform**: iOS and Android support
- **Real-time Tracking**: Live location updates
- **Offline Support**: Basic functionality without internet
- **Push Notifications**: Ride status updates
- **Multiple Payment Options**: Wallet, UPI, Card, Cash

## Setup

```bash
npm install
npx expo start
```

## Project Structure

```
src/
├── screens/           # Screen components
│   ├── SplashScreen.js
│   ├── LoginScreen.js
│   ├── OTPScreen.js
│   ├── OnboardingScreen.js
│   ├── HomeScreen.js
│   ├── BookRideScreen.js
│   ├── RideTrackingScreen.js
│   ├── RideScreen.js
│   ├── EarningsScreen.js
│   └── ProfileScreen.js
├── components/        # Reusable components
├── navigation/        # Navigation configuration
├── context/          # React Context providers
├── services/         # API services
└── utils/            # Helper functions
```

## Configuration

Update `src/services/api.js` with your backend URL:
```javascript
export const API_URL = 'http://your-backend-url:5000/api';
```

## Building

### Android
```bash
cd android
./gradlew assembleRelease
```

### iOS
```bash
cd ios
xcodebuild -workspace Synclare.xcworkspace -scheme Synclare -configuration Release
```

## Dependencies

- React Native 0.72+
- Expo SDK 49+
- React Navigation 6+
- React Native Maps
- Socket.io Client
- Axios
- React Native Paper
