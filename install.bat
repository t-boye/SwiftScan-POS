@echo off
echo ============================================
echo     SwiftScan POS Installation Script
echo ============================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python 3.8 or higher from https://python.org
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js 16 or higher from https://nodejs.org
    pause
    exit /b 1
)

echo Python and Node.js detected successfully!
echo.

echo Setting up Backend...
cd backend

REM Create virtual environment
echo Creating Python virtual environment...
python -m venv venv
if errorlevel 1 (
    echo ERROR: Failed to create virtual environment
    pause
    exit /b 1
)

REM Activate virtual environment and install dependencies
echo Activating virtual environment and installing dependencies...
call venv\Scripts\activate.bat
pip install -r requirements.txt
if errorlevel 1 (
    echo ERROR: Failed to install Python dependencies
    pause
    exit /b 1
)

REM Copy environment file
if not exist .env (
    echo Creating environment configuration file...
    copy .env.example .env
)

REM Initialize database
echo Initializing database...
python init_db.py
if errorlevel 1 (
    echo ERROR: Failed to initialize database
    pause
    exit /b 1
)

echo Backend setup completed successfully!
echo.

REM Setup Frontend
echo Setting up Frontend...
cd ..\frontend

echo Installing Node.js dependencies...
npm install
if errorlevel 1 (
    echo ERROR: Failed to install Node.js dependencies
    pause
    exit /b 1
)

echo Frontend setup completed successfully!
echo.

echo ============================================
echo     Installation Complete!
echo ============================================
echo.
echo To start the application:
echo.
echo 1. Start Backend (in backend directory):
echo    venv\Scripts\activate
echo    python main.py
echo.
echo 2. Start Frontend (in frontend directory):
echo    npm run dev
echo.
echo Default Admin Login:
echo    Username: admin
echo    Password: admin123
echo.
echo Backend will run on: http://localhost:8000
echo Frontend will run on: http://localhost:5173
echo.
pause