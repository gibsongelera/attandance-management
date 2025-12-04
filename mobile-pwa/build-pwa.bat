@echo off
echo Building PWA (Progressive Web App) for ZPPSU Attendance Management System...

echo.
echo Changing to PWA directory...
cd /d "%~dp0"

echo.
echo Step 1: Installing dependencies...
call npm install

echo.
echo Step 2: Building production version...
call npm run build

echo.
echo Step 3: Build completed!
echo.
echo The PWA is ready in the 'build' folder.
echo.
echo To serve the PWA:
echo 1. Install serve: npm install -g serve
echo 2. Serve the app: serve -s build -p 3000
echo 3. Open: http://localhost:3000
echo.
echo The PWA can be installed on mobile devices by:
echo 1. Opening the URL in mobile browser
echo 2. Tapping "Add to Home Screen" or "Install App"
echo.
echo For production deployment:
echo - Upload the 'build' folder contents to your web server
echo - Configure HTTPS (required for PWA features)
echo - Update the backend API URL in the source code

pause
