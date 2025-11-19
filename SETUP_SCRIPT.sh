#!/bin/bash

# 🚀 Vibe Coder - One-Command Setup Script
# This script automates the entire setup process

set -e

echo "🚀 Starting Vibe Coder Setup..."
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Check if Live Share is installed
echo -e "${BLUE}📦 Step 1: Checking Live Share Extension...${NC}"
if code --list-extensions | grep -q "ms-vsliveshare.vsliveshare"; then
    echo -e "${GREEN}✓ Live Share already installed${NC}"
else
    echo "Installing Live Share..."
    code --install-extension ms-vsliveshare.vsliveshare
    echo -e "${GREEN}✓ Live Share installed${NC}"
fi
echo ""

# Step 2: Set up environment variables
echo -e "${BLUE}📝 Step 2: Setting up environment variables...${NC}"
cd webapp

if [ -f .env ]; then
    echo -e "${YELLOW}⚠ .env file already exists${NC}"
    read -p "Do you want to overwrite it? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        rm .env
    else
        echo "Skipping .env creation..."
    fi
fi

if [ ! -f .env ]; then
    echo "Creating .env file..."
    read -p "Enter your OpenAI API Key: " OPENAI_KEY
    echo "OPENAI_API_KEY=$OPENAI_KEY" > .env
    echo -e "${GREEN}✓ .env file created${NC}"
else
    echo -e "${GREEN}✓ Using existing .env file${NC}"
fi
echo ""

# Step 3: Install dependencies (if needed)
echo -e "${BLUE}📦 Step 3: Checking webapp dependencies...${NC}"
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    echo -e "${GREEN}✓ Dependencies installed${NC}"
else
    echo -e "${GREEN}✓ Dependencies already installed${NC}"
fi
echo ""

# Step 4: Start the dev server in background
echo -e "${BLUE}🌐 Step 4: Starting web app...${NC}"
npm run dev > /dev/null 2>&1 &
WEBAPP_PID=$!
echo -e "${GREEN}✓ Web app starting on http://localhost:3001 (PID: $WEBAPP_PID)${NC}"
echo "Waiting for server to be ready..."
sleep 3
echo ""

# Step 5: Install the extension
echo -e "${BLUE}🔌 Step 5: Installing VS Code extension...${NC}"
cd ../extension
if [ -f vibe-coder-0.1.0.vsix ]; then
    code --install-extension vibe-coder-0.1.0.vsix
    echo -e "${GREEN}✓ Extension installed${NC}"
else
    echo -e "${YELLOW}⚠ Extension package not found. Compiling and packaging...${NC}"
    npm run compile
    npm run package
    code --install-extension vibe-coder-0.1.0.vsix
    echo -e "${GREEN}✓ Extension compiled and installed${NC}"
fi
echo ""

# Final instructions
echo -e "${GREEN}═══════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 Setup Complete!${NC}"
echo -e "${GREEN}═══════════════════════════════════════${NC}"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo "1. Restart VS Code (⌘+Shift+P → 'Reload Window')"
echo "2. Look for the purple Vibe Coder icon in the left sidebar"
echo "3. Click it to start coding with AI!"
echo ""
echo -e "${YELLOW}Important:${NC}"
echo "- Web app is running in the background (PID: $WEBAPP_PID)"
echo "- To stop it: kill $WEBAPP_PID"
echo "- To restart it: cd webapp && npm run dev"
echo ""
echo -e "${BLUE}Quick Test:${NC}"
echo "Type 'Create a React button' and press ⌘+Enter"
echo ""
echo "Happy coding! 🚀"
