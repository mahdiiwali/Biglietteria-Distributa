# =============================================================================
# Blockchain Service Dockerfile — Hardhat Ethereum Node
# =============================================================================
# This replaces the old custom Node.js blockchain simulation.
# It runs a real local Ethereum development network (Hardhat) and deploys
# the TicketingLedger.sol smart contract automatically on startup.
# =============================================================================

# 1. Base image: Node 20 on lightweight Alpine Linux
FROM node:20-alpine

# 2. Install bash and curl (needed by start.sh health-check)
RUN apk add --no-cache bash curl

# 3. Set working directory inside the container
WORKDIR /app

# 4. Copy package manifests and install dependencies
#    (copy before source so Docker caches the npm install layer)
COPY package*.json ./
RUN npm install

# 5. Copy all project files (contracts/, scripts/, config, etc.)
COPY . .

# 6. Make the startup script executable
RUN chmod +x start.sh

# 7. Pre-compile the Solidity contract during image build
#    (faster container startup — compilation is already done)
RUN npx hardhat compile

# 8. Expose the Ethereum JSON-RPC port
#    8545 is the standard port for Ethereum nodes (Geth, Hardhat, Ganache)
EXPOSE 8545

# 9. Start: boot node + deploy contract (via start.sh)
CMD ["bash", "start.sh"]
