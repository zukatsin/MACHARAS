#!/bin/bash

echo "╔════════════════════════════════════════════════════════╗"
echo "║        ICP Platform - Development Setup                ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if backend directory exists
BACKEND_DIR="../softgen-masterr"
if [ ! -d "$BACKEND_DIR" ]; then
    echo -e "${YELLOW}⚠️  Backend directory not found at $BACKEND_DIR${NC}"
    echo "Please update BACKEND_DIR in this script"
    exit 1
fi

echo -e "${BLUE}📦 Starting Backend Server...${NC}"
# Start backend in background
(cd "$BACKEND_DIR" && ./start_backend.sh) &
BACKEND_PID=$!
echo -e "${GREEN}✓ Backend started (PID: $BACKEND_PID)${NC}"
echo ""

# Wait for backend to be ready
echo -e "${YELLOW}⏳ Waiting for backend to be ready...${NC}"
sleep 5

echo -e "${BLUE}📦 Starting Frontend Server...${NC}"
# Start frontend
npm run dev

# Cleanup on exit
trap "kill $BACKEND_PID 2>/dev/null" EXIT

echo ""
echo -e "${GREEN}✓ Development servers stopped${NC}"
