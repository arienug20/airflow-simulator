#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=== AirFlow Room Simulator ==="

if [ ! -d "backend/venv" ]; then
    echo "[Backend] Creating virtual environment..."
    cd backend
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt -q
    cd "$SCRIPT_DIR"
    echo "[Backend] Virtual environment ready."
else
    echo "[Backend] Virtual environment already exists."
fi

if [ ! -d "frontend/node_modules" ]; then
    echo "[Frontend] Installing dependencies..."
    cd frontend
    npm install
    cd "$SCRIPT_DIR"
    echo "[Frontend] Dependencies installed."
else
    echo "[Frontend] Dependencies already installed."
fi

echo ""
echo "Starting backend on http://localhost:8000 ..."
cd "$SCRIPT_DIR/backend"
source venv/bin/activate
python main.py &
BACKEND_PID=$!

echo "Starting frontend on http://localhost:3000 ..."
cd "$SCRIPT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "=== Servers running ==="
echo "Backend:  http://localhost:8000 (PID: $BACKEND_PID)"
echo "Frontend: http://localhost:3000 (PID: $FRONTEND_PID)"
echo "Press Ctrl+C to stop both."

cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    wait 2>/dev/null
    echo "Done."
}
trap cleanup EXIT INT TERM

wait
