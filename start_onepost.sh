#!/bin/bash

echo "=========================================="
echo "   Starting OnePost Full-Stack Studio     "
echo "=========================================="

lsof -ti :8000 | xargs kill -9 2>/dev/null
lsof -ti :5173 | xargs kill -9 2>/dev/null

cd ~/onepost/backend
source venv/bin/activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!

cd ~/onepost/frontend
npm run dev -- --host 127.0.0.1 --port 5173 &
FRONTEND_PID=$!

trap "echo ''; echo 'Shutting down OnePost...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" SIGINT SIGTERM

echo ""
echo "-> Backend API:  http://127.0.0.1:8000/docs"
echo "-> Frontend App: http://127.0.0.1:5173/"
echo "Press Ctrl+C to stop both servers."
echo ""

wait
