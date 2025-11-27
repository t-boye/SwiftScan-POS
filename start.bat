@echo off
echo ============================================
echo        Starting SwiftScan POS System
echo ============================================
echo.

REM Start backend in a new window
echo Starting Backend Server...
start "SwiftScan Backend" cmd /k "cd backend && venv\Scripts\activate && python main.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend in a new window
echo Starting Frontend Development Server...
start "SwiftScan Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Both servers are starting...
echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:5173
echo.
echo Default Admin Login:
echo Username: admin
echo Password: admin123
echo.
pause