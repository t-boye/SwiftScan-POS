#!/bin/bash

echo "============================================"
echo "     SwiftScan POS Installation Script"
echo "============================================"
echo

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "ERROR: Python 3 is not installed"
    echo "Please install Python 3.8 or higher"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed"
    echo "Please install Node.js 16 or higher from https://nodejs.org"
    exit 1
fi

echo "Python and Node.js detected successfully!"
echo

echo "Setting up Backend..."
cd backend

# Create virtual environment
echo "Creating Python virtual environment..."
python3 -m venv venv
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to create virtual environment"
    exit 1
fi

# Activate virtual environment and install dependencies
echo "Activating virtual environment and installing dependencies..."
source venv/bin/activate
pip install -r requirements.txt
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to install Python dependencies"
    exit 1
fi

# Copy environment file
if [ ! -f .env ]; then
    echo "Creating environment configuration file..."
    cp .env.example .env
fi

# Initialize database
echo "Initializing database..."
python init_db.py
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to initialize database"
    exit 1
fi

echo "Backend setup completed successfully!"
echo

# Setup Frontend
echo "Setting up Frontend..."
cd ../frontend

echo "Installing Node.js dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to install Node.js dependencies"
    exit 1
fi

echo "Frontend setup completed successfully!"
echo

echo "============================================"
echo "     Installation Complete!"
echo "============================================"
echo
echo "To start the application:"
echo
echo "1. Start Backend (in backend directory):"
echo "   source venv/bin/activate"
echo "   python main.py"
echo
echo "2. Start Frontend (in frontend directory):"
echo "   npm run dev"
echo
echo "Default Admin Login:"
echo "   Username: admin"
echo "   Password: admin123"
echo
echo "Backend will run on: http://localhost:8000"
echo "Frontend will run on: http://localhost:5173"
echo