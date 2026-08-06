#!/bin/bash

echo "Starting Synclare Platform..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Install root dependencies
echo "Installing root dependencies..."
npm install

# Install backend dependencies
echo ""
echo "Installing backend dependencies..."
cd backend && npm install && cd ..

# Install admin dashboard dependencies
echo ""
echo "Installing admin dashboard dependencies..."
cd admin-dashboard && npm install && cd ..

# Install mobile app dependencies
echo ""
echo "Installing mobile app dependencies..."
cd mobile-app && npm install && cd ..

echo ""
echo "=========================================="
echo "Installation complete!"
echo ""
echo "To start the platform:"
echo "  - Backend + Admin: npm run dev"
echo "  - Backend only: npm run dev:backend"
echo "  - Admin only: npm run dev:admin"
echo "  - Mobile app: npm run dev:mobile"
echo "  - All (Docker): npm run start:all"
echo "=========================================="
