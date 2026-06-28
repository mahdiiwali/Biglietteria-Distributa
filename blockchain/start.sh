#!/bin/bash
# =============================================================================
# start.sh — Hardhat node startup script
#
# This script runs when the blockchain Docker container boots:
# 1. Starts the Hardhat local Ethereum node in the background
# 2. Waits for the node to be ready to accept connections
# 3. Deploys the TicketingLedger smart contract
# 4. Keeps the node running in the foreground
# =============================================================================

set -e

echo "⛓️  Starting Biglietteria Blockchain Service (Ethereum / Hardhat)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Step 1: Start the Hardhat node in the background
echo "🌐 Booting Hardhat Ethereum node on 0.0.0.0:8545..."
npx hardhat node --hostname 0.0.0.0 --port 8545 &
HARDHAT_PID=$!

# Step 2: Wait for the node to become available (poll every second for up to 30s)
echo "⏳ Waiting for node to accept connections..."
for i in $(seq 1 30); do
  if curl -s -X POST http://localhost:8545 \
    -H "Content-Type: application/json" \
    -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
    > /dev/null 2>&1; then
    echo "✅ Hardhat node is ready! (took ${i}s)"
    break
  fi
  sleep 1
done

# Step 3: Compile and deploy the smart contract
echo ""
echo "📦 Compiling TicketingLedger.sol..."
npx hardhat compile

echo ""
echo "🚀 Deploying TicketingLedger smart contract..."
npx hardhat run scripts/deploy.ts --network localhost

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Blockchain service fully initialized!"
echo "🔗 RPC Endpoint:  http://localhost:8545"
echo "📋 Chain ID:      31337 (Hardhat)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Step 4: Keep the Hardhat node process running in foreground
wait $HARDHAT_PID
