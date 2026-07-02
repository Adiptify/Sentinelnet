#!/bin/bash
set -e

# Start ollama serve in the background
echo "Starting Ollama daemon..."
ollama serve &
OLLAMA_PID=$!

# Wait for Ollama to be available
echo "Waiting for Ollama API to be ready..."
until curl -s http://localhost:11434/api/version > /dev/null; do
  sleep 1
done
echo "Ollama API is ready."

# Run the FastAPI application
echo "Starting FastAPI server..."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2
