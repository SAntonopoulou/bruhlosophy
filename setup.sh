#!/bin/bash

# A script to set up the Bruhlosophy development environment on a new machine.
# This script will:
# 1. Set up the Python virtual environment for the backend.
# 2. Install all necessary Python packages.
# 3. Create a template .env file for your secrets.
# 4. Install all necessary Node.js packages for the frontend.

# Add some color for the output, 'cause we're not normies.
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Starting Bruhlosophy project setup... let's get this bread.${NC}"

# --- Backend Setup ---
echo -e "\n${YELLOW}Setting up the backend engine...${NC}"

# 1. Create Python virtual environment
if [ ! -d ".venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv .venv
    if [ $? -ne 0 ]; then
        echo "Failed to create virtual environment. Make sure python3 and venv are installed."
        exit 1
    fi
else
    echo "Virtual environment already exists."
fi

# 2. Activate virtual environment and install requirements
echo "Activating venv and installing Python homies from requirements.txt..."
source .venv/bin/activate
pip install -r requirements.txt
if [ $? -ne 0 ]; then
    echo "Failed to install Python requirements. Check your pip and requirements.txt file."
    exit 1
fi
echo "Backend dependencies installed."

# 3. Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    echo "Creating .env file... don't forget to fill this out with your secrets, my dogg."
    # Create a template with placeholder values
    cat > .env << EOL
# Your Stripe API Keys (Keep these safe!)
STRIPE_API_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# Your Frontend URL
FRONTEND_URL="http://localhost:5173"

# Your Stripe Product Price IDs
PRO_PRICE_ID="price_..."
GIGACHAD_PRICE_ID="price_..."
EOL
else
    echo ".env file already exists. Make sure your secrets are in there."
fi

# --- Frontend Setup ---
echo -e "\n${YELLOW}Setting up the frontend body kit...${NC}"

# 4. Navigate to frontend and install npm dependencies
if [ -d "frontend" ]; then
    cd frontend
    echo "Installing Node homies from package.json..."
    npm install
    if [ $? -ne 0 ]; then
        echo "Failed to install npm dependencies. Make sure Node.js and npm are installed."
        exit 1
    fi
    cd .. # Go back to the root directory
    echo "Frontend dependencies installed."
else
    echo "Could not find frontend directory."
    exit 1
fi

echo -e "\n${GREEN}Aight, setup complete! You're ready to cook.${NC}"
echo -e "Just fire up your backend and frontend servers from your IDE and start stackin' racks."
echo -e "Peace out, homie. 🚀"