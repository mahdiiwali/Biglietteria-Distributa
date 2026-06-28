import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * Deploy script for TicketingLedger smart contract.
 *
 * This script is executed automatically when the Docker container starts.
 * It deploys the contract to the local Hardhat node and writes the contract
 * address to a shared file so the backend can read it.
 */
async function main() {
  console.log("🚀 Starting TicketingLedger contract deployment...");

  // Get the deployer account (Hardhat Account #0 by default)
  const [deployer] = await ethers.getSigners();
  console.log(`📋 Deploying from account: ${deployer.address}`);
  console.log(`💰 Account balance: ${ethers.formatEther(await ethers.provider.getBalance(deployer.address))} ETH`);

  // Get the contract factory and deploy
  const TicketingLedger = await ethers.getContractFactory("TicketingLedger");
  const contract = await TicketingLedger.deploy();

  // Wait for deployment transaction to be mined
  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  console.log(`✅ TicketingLedger deployed successfully!`);
  console.log(`📍 Contract Address: ${contractAddress}`);
  console.log(`🔗 Network: Hardhat Local (chainId: 31337)`);

  // Write contract address to a shared JSON file so the backend can read it
  // This file is written to /app/contract-address.json inside the container
  const outputPath = path.join(__dirname, "..", "contract-address.json");
  const output = {
    address: contractAddress,
    network: "localhost",
    chainId: 31337,
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
  };

  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  console.log(`💾 Contract address saved to: ${outputPath}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
