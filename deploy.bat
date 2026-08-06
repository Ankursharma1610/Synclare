@echo off
cls
echo ==========================================
echo  SYNCLARE APPLICATION DEPLOYMENT
echo ==========================================
echo.

REM Check if we're in the right directory
if not exist "package.json" (
    echo [ERROR] Please run this script from the synclare root directory
    exit /b 1
)

echo [1/5] Installing root dependencies...
call npm install
if errorlevel 1 (
    echo [ERROR] Failed to install root dependencies
    exit /b 1
)
echo [OK] Root dependencies installed

echo.
echo [2/5] Setting up Backend...
cd backend

REM Check if .env exists
if not exist ".env" (
    echo [INFO] Creating .env file from .env.example
    copy .env.example .env
    echo [WARNING] Please edit backend\.env with your production values
)

echo Installing backend dependencies...
call npm install
if errorlevel 1 (
    echo [ERROR] Failed to install backend dependencies
    cd ..
    exit /b 1
)

echo Running database migrations...
node scripts\migrate.js
if errorlevel 1 (
    echo [WARNING] Migration may have failed or already exists
)

cd ..
echo [OK] Backend setup complete

echo.
echo [3/5] Building Admin Dashboard...
cd admin-dashboard

echo Installing admin dependencies...
call npm install
if errorlevel 1 (
    echo [ERROR] Failed to install admin dependencies
    cd ..
    exit /b 1
)

echo Building for production...
call npm run build
if errorlevel 1 (
    echo [ERROR] Build failed
    cd ..
    exit /b 1
)

if exist "build" (
    echo [OK] Admin dashboard built successfully
) else (
    echo [ERROR] Build directory not found
    cd ..
    exit /b 1
)

cd ..

echo.
echo [4/5] Preparing Mobile App...
cd mobile-app

if not exist "node_modules" (
    echo Installing mobile app dependencies...
    call npm install
    if errorlevel 1 (
        echo [WARNING] Failed to install mobile dependencies
    )
) else (
    echo [OK] Mobile dependencies already installed
)

cd ..

echo.
echo ==========================================
echo  DEPLOYMENT COMPLETE!
echo ==========================================
echo.
echo NEXT STEPS:
echo.
echo 1. Start Backend:
echo    cd backend ^&^& npm start
echo    API: http://localhost:5000
echo.
echo 2. Start Admin Dashboard:
echo    cd admin-dashboard ^&^& npm start
echo    OR: npx serve -s admin-dashboard/build -l 3000
echo    URL: http://localhost:3000
echo.
echo 3. Start Mobile App:
echo    cd mobile-app ^&^& npx expo start
echo    Scan QR code with Expo Go
echo.
echo ==========================================
echo  ADMIN LOGIN:
echo  Email: admin@synclare.com
echo  Password: admin123
echo ==========================================
echo.
pause
