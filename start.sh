#!/bin/bash

echo "============================================"
echo "        Starting SwiftScan POS System"
echo "============================================"
echo

# Function to start backend
start_backend() {
    echo "Starting Backend Server..."
    cd backend
    source venv/bin/activate
    python main.py
}

# Function to start frontend
start_frontend() {
    echo "Starting Frontend Development Server..."
    cd frontend
    npm run dev
}

# Check if tmux is available for better session management
if command -v tmux &> /dev/null; then
    echo "Using tmux for session management..."

    # Create new tmux session
    tmux new-session -d -s swiftscan-pos

    # Split window
    tmux split-window -h

    # Start backend in left pane
    tmux send-keys -t swiftscan-pos:0.0 'cd backend && source venv/bin/activate && python main.py' Enter

    # Start frontend in right pane
    tmux send-keys -t swiftscan-pos:0.1 'cd frontend && npm run dev' Enter

    # Attach to session
    tmux attach-session -t swiftscan-pos

elif command -v screen &> /dev/null; then
    echo "Using screen for session management..."

    # Start backend in screen
    screen -dmS swiftscan-backend bash -c 'cd backend && source venv/bin/activate && python main.py'

    # Start frontend in screen
    screen -dmS swiftscan-frontend bash -c 'cd frontend && npm run dev'

    echo "Backend and Frontend started in screen sessions"
    echo "To attach to backend: screen -r swiftscan-backend"
    echo "To attach to frontend: screen -r swiftscan-frontend"
    echo "To list sessions: screen -ls"

else
    echo "Starting servers in background..."
    echo "Note: Install tmux or screen for better session management"

    # Start backend in background
    (cd backend && source venv/bin/activate && python main.py) &
    backend_pid=$!

    # Wait a moment for backend to start
    sleep 3

    # Start frontend in background
    (cd frontend && npm run dev) &
    frontend_pid=$!

    echo "Backend PID: $backend_pid"
    echo "Frontend PID: $frontend_pid"
    echo
    echo "To stop the servers:"
    echo "kill $backend_pid $frontend_pid"
fi

echo
echo "Servers are starting..."
echo
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:5173"
echo
echo "Default Admin Login:"
echo "Username: admin"
echo "Password: admin123"