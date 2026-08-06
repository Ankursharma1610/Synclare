#!/bin/bash

echo "🚀 Deploying Synclare Application..."
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "Please run this script from the synclare root directory"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Backend Deployment
echo ""
echo "🔧 Setting up Backend..."
cd backend

# Check if .env exists
if [ ! -f ".env" ]; then
    print_warning "Creating .env file from .env.example"
    cp .env.example .env
    print_warning "Please edit backend/.env with your production values"
fi

# Install dependencies
npm install

# Run database migrations
print_status "Running database migrations..."
node scripts/migrate.js || print_warning "Migration may have failed or already exists"

cd ..

# Admin Dashboard Build
echo ""
echo "🏗️  Building Admin Dashboard..."
cd admin-dashboard

# Install dependencies
npm install

# Build for production
print_status "Building admin dashboard for production..."
npm run build

if [ -d "build" ]; then
    print_status "Admin dashboard built successfully"
else
    print_error "Build failed - build directory not found"
    exit 1
fi

cd ..

# Mobile App Preparation
echo ""
echo "📱 Preparing Mobile App..."
cd mobile-app

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    print_status "Installing mobile app dependencies..."
    npm install
fi

cd ..

# Create deployment summary
echo ""
echo "=========================================="
echo "🎉 DEPLOYMENT COMPLETE!"
echo "=========================================="
echo ""
echo "📋 Next Steps:"
echo ""
echo "1. Backend:"
echo "   cd backend && npm start"
echo "   API will be available at: http://localhost:5000"
echo ""
echo "2. Admin Dashboard:"
echo "   cd admin-dashboard && npm start"
echo "   OR serve the build folder:"
echo "   npx serve -s admin-dashboard/build -l 3000"
echo "   Admin available at: http://localhost:3000"
echo ""
echo "3. Mobile App:"
echo "   cd mobile-app && npx expo start"
echo "   Scan QR code with Expo Go app"
echo ""
echo "🔐 Default Admin Credentials:"
echo "   Email: admin@synclare.com"
echo "   Password: admin123"
echo ""
echo "📚 Documentation:"
echo "   - Integration Guide: ./INTEGRATION.md"
echo "   - Backend API: ./backend/README.md"
echo "   - Admin Panel: ./admin-dashboard/README.md"
echo "   - Mobile App: ./mobile-app/README.md"
echo "=========================================="
