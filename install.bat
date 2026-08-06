@echo off
echo Starting Synclare Platform...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo Node.js is not installed. Please install Node.js 18+ first.
    exit /b 1
)

REM Install root dependencies
echo Installing root dependencies...
call npm install

REM Install backend dependencies
echo.
echo Installing backend dependencies...
cd backend
call npm install
cd ..

REM Install admin dashboard dependencies
echo.
echo Installing admin dashboard dependencies...
cd admin-dashboard
call npm install
cd ..

REM Install mobile app dependencies
echo.
echo Installing mobile app dependencies...
cd mobile-app
call npm install
cd ..

echo.
echo ==========================================
echo Installation complete!
echo.
echo To start the platform:
echo   - Backend + Admin: npm run dev
echo   - Backend only: npm run dev:backend
echo   - Admin only: npm run dev:admin
echo   - Mobile app: npm run dev:mobile
echo   - All (Docker): npm run start:all
echo ==========================================
