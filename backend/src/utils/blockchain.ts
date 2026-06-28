import { ethers, ContractTransactionResponse } from 'ethers';
import * as fs from 'fs';
import * as path from 'path';

// ============================================================================
// ABI — Application Binary Interface for TicketingLedger.sol
// This tells ethers.js exactly how to call the smart contract functions.
// The ABI matches the functions defined in contracts/TicketingLedger.sol
// ============================================================================
const TICKETING_LEDGER_ABI = [
  // Write functions (send Ethereum transactions, cost gas)
  'function recordAction(uint8 action, string calldata ticketId, string calldata eventId, string calldata seatId, string calldata holderName) external',

  // Read functions (free, no gas, just read EVM state)
  'function getEventCount() external view returns (uint256)',
  'function getEvent(uint256 index) external view returns (tuple(uint8 action, string ticketId, string eventId, string seatId, string holderName, uint256 timestamp, address caller))',
  'function getAllEvents() external view returns (tuple(uint8 action, string ticketId, string eventId, string seatId, string holderName, uint256 timestamp, address caller)[])',

  // Ethereum Events (emitted on every write — searchable in logs)
  'event TicketActionRecorded(uint8 indexed action, string ticketId, string holderName, uint256 timestamp, address indexed caller)',
];

// ============================================================================
// ACTION TYPE ENUM — Must match the Solidity enum order exactly
// enum ActionType { Purchase=0, Cancel=1, Validate=2, Transfer=3 }
// ============================================================================
enum ActionType {
  Purchase = 0,
  Cancel   = 1,
  Validate = 2,
  Transfer = 3,
}

// ============================================================================
// BLOCKCHAIN SERVICE CLASS
// ============================================================================
class EthereumBlockchainService {
  private provider: ethers.JsonRpcProvider | null = null;
  private signer: ethers.Wallet | null = null;
  private contract: ethers.Contract | null = null;
  private initialized = false;

  /**
   * Lazy-initialize the ethers.js connection to the Hardhat node.
   * Called the first time any method is used.
   */
  private async init(): Promise<void> {
    if (this.initialized) return;

    try {
      const rpcUrl = process.env.HARDHAT_RPC_URL || 'http://localhost:8545';
      const privateKey = process.env.DEPLOYER_PRIVATE_KEY ||
        '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'; // Hardhat Account #0

      // Connect to the local Hardhat Ethereum node
      this.provider = new ethers.JsonRpcProvider(rpcUrl);

      // Create a wallet (signer) from the private key — signs transactions
      this.signer = new ethers.Wallet(privateKey, this.provider);

      // Get the contract address — try env var first, then the JSON file written by deploy script
      const contractAddress = await this.resolveContractAddress();

      if (!contractAddress) {
        throw new Error('CONTRACT_ADDRESS not set and contract-address.json not found');
      }

      // Create an ethers Contract instance — the main interface to the smart contract
      this.contract = new ethers.Contract(contractAddress, TICKETING_LEDGER_ABI, this.signer);

      this.initialized = true;
      console.log(`⛓️  Connected to TicketingLedger at: ${contractAddress}`);
      console.log(`⛓️  Ethereum node: ${rpcUrl}`);
      console.log(`⛓️  Signer (deployer): ${this.signer.address}`);
    } catch (error: any) {
      console.error('❌ Failed to initialize Ethereum blockchain service:', error.message);
      this.initialized = false;
      throw error;
    }
  }

  /**
   * Resolve the deployed contract address.
   * Priority: ENV variable > contract-address.json file
   */
  private async resolveContractAddress(): Promise<string | null> {
    // 1. Check environment variable (set in docker-compose or .env)
    if (process.env.CONTRACT_ADDRESS) {
      return process.env.CONTRACT_ADDRESS;
    }

    // 2. Read from the JSON file written by the deploy script
    // The blockchain container writes this file; the backend reads it
    const possiblePaths = [
      // When running inside Docker (backend container reads blockchain's mounted file)
      '/app/blockchain/contract-address.json',
      // When running locally (backend/src -> ../../blockchain)
      path.join(__dirname, '..', '..', '..', 'blockchain', 'contract-address.json'),
      // Fallback: same directory
      path.join(__dirname, 'contract-address.json'),
    ];

    for (const filePath of possiblePaths) {
      if (fs.existsSync(filePath)) {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        console.log(`📋 Read contract address from: ${filePath}`);
        return data.address;
      }
    }

    // 3. Use the deterministic Hardhat first-deployment address as last resort
    // When Account #0 deploys the first contract on a fresh Hardhat node,
    // the address is always the same: 0x5FbDB2315678afecb367f032d93F642f64180aa3
    const deterministicAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
    console.warn(`⚠️  Using deterministic Hardhat contract address: ${deterministicAddress}`);
    return deterministicAddress;
  }

  /**
   * Internal helper that calls recordAction on the smart contract
   * and returns the real Ethereum transaction hash.
   */
  private async sendTransaction(
    action: ActionType,
    ticketId: string,
    eventId: string,
    seatId: string,
    holderName: string
  ): Promise<string> {
    await this.init();

    if (!this.contract) throw new Error('Contract not initialized');

    const actionNames = ['Purchase', 'Cancel', 'Validate', 'Transfer'];
    console.log(`⛓️  Sending Ethereum tx: recordAction(${actionNames[action]}, ${ticketId})`);

    // Call the smart contract function — this sends a real Ethereum transaction
    const tx: ContractTransactionResponse = await this.contract.recordAction(
      action,
      ticketId,
      eventId,
      seatId,
      holderName
    );

    // Wait for the transaction to be mined (Hardhat auto-mines instantly)
    const receipt = await tx.wait();

    const txHash = receipt?.hash || tx.hash;
    console.log(`✅ Ethereum tx mined! Hash: ${txHash}`);
    return txHash;
  }

  // =========================================================================
  // PUBLIC API — called by tickets.ts routes
  // =========================================================================

  /** Records a ticket purchase on the Ethereum blockchain. */
  async recordPurchase(ticketId: string, eventId: string, seatId: string, holderName: string): Promise<string> {
    return this.sendTransaction(ActionType.Purchase, ticketId, eventId, seatId, holderName);
  }

  /** Records a ticket cancellation on the Ethereum blockchain. */
  async recordCancel(ticketId: string, eventId: string, seatId: string, holderName: string): Promise<string> {
    return this.sendTransaction(ActionType.Cancel, ticketId, eventId, seatId, holderName);
  }

  /** Records a ticket validation (entrance scan) on the Ethereum blockchain. */
  async recordValidation(ticketId: string, eventId: string, seatId: string, holderName: string): Promise<string> {
    return this.sendTransaction(ActionType.Validate, ticketId, eventId, seatId, holderName);
  }

  /** Records a ticket name transfer on the Ethereum blockchain. */
  async recordTransfer(ticketId: string, eventId: string, seatId: string, holderName: string): Promise<string> {
    return this.sendTransaction(ActionType.Transfer, ticketId, eventId, seatId, holderName);
  }

  /** Fetches all ticket events stored in the smart contract (read-only, no gas). */
  async getAllTicketEvents(): Promise<any[]> {
    await this.init();
    if (!this.contract) return [];
    const events = await this.contract.getAllEvents();
    return events;
  }
}

// Export a singleton instance — shared across all routes
export const blockchainService = new EthereumBlockchainService();
