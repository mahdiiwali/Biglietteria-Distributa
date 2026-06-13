import crypto from 'crypto';
import axios from 'axios';

// ============================================================================
// TRANSACTION INTERFACE
// ============================================================================
// Represents a single transaction recorded on the blockchain ledger.
// In the ticketing context, these log ticket life-cycle events.
export interface Transaction {
  type: 'purchase' | 'cancel' | 'transfer' | 'validate';
  ticketId: string;
  eventId: string;
  seatId: string;
  holderName: string;
  timestamp: string;
}

// ============================================================================
// BLOCK INTERFACE
// ============================================================================
// Represents a single block in the blockchain.
export interface Block {
  index: number;         // Position of the block in the chain (0-indexed)
  timestamp: number;     // Milliseconds timestamp when the block was created
  transactions: Transaction[]; // List of transactions stored in this block
  proof: number;         // Nonce found by the mining Proof of Work
  previousHash: string;  // SHA-256 hash of the preceding block
  hash: string;          // Cryptographic signature of this block's data
}

// ============================================================================
// BLOCKCHAIN ENGINE CLASS
// ============================================================================
export class Blockchain {
  public chain: Block[];
  public currentTransactions: Transaction[];
  public nodes: Set<string>;

  constructor() {
    this.chain = [];
    this.currentTransactions = [];
    this.nodes = new Set();

    // 1. Create the Genesis Block (the first block in the blockchain)
    // It has no previous block, so previousHash is set to '1' and proof is set to 100.
    this.createGenesisBlock();
  }

  // Creates the initial block of the chain
  private createGenesisBlock(): void {
    const genesisBlock: Block = {
      index: 1,
      timestamp: Date.now(),
      transactions: [],
      proof: 100,
      previousHash: '1',
      hash: '',
    };
    // Compute the hash signature for this Genesis block
    genesisBlock.hash = this.hash(genesisBlock);
    // Push it onto the chain
    this.chain.push(genesisBlock);
  }

  // Returns the last block in the blockchain array
  public lastBlock(): Block {
    return this.chain[this.chain.length - 1];
  }

  // ============================================================================
  // MINING A NEW BLOCK
  // ============================================================================
  // Packages current transactions into a new block, computes the hash,
  // and resets the pending transactions list.
  public createBlock(proof: number, previousHash: string): Block {
    const block: Block = {
      index: this.chain.length + 1,
      timestamp: Date.now(),
      transactions: this.currentTransactions,
      proof: proof,
      previousHash: previousHash || this.hash(this.lastBlock()),
      hash: '',
    };

    // Compute cryptographic signature
    block.hash = this.hash(block);

    // Empty the pool of pending transactions (they are now written in a block)
    this.currentTransactions = [];

    // Append block to ledger
    this.chain.push(block);
    return block;
  }

  // ============================================================================
  // REGISTER TRANSACTION
  // ============================================================================
  // Adds a transaction to the pool of current transactions, waiting to be mined.
  public addTransaction(
    type: 'purchase' | 'cancel' | 'transfer' | 'validate',
    ticketId: string,
    eventId: string,
    seatId: string,
    holderName: string
  ): number {
    const tx: Transaction = {
      type,
      ticketId,
      eventId,
      seatId,
      holderName,
      timestamp: new Date().toISOString(),
    };

    this.currentTransactions.push(tx);

    // Returns the index of the block that will hold this transaction
    return this.lastBlock().index + 1;
  }

  // ============================================================================
  // SHA-256 CRYPTOGRAPHIC HASH
  // ============================================================================
  // Computes the SHA-256 hash signature of a block's metadata.
  public hash(block: Block): string {
    // 1. Order block properties key-by-key to guarantee hash consistency
    const blockString = JSON.stringify({
      index: block.index,
      timestamp: block.timestamp,
      transactions: block.transactions,
      proof: block.proof,
      previousHash: block.previousHash,
    });

    // 2. Hash block string using Node's crypto library
    return crypto
      .createHash('sha256')
      .update(blockString)
      .digest('hex');
  }

  // ============================================================================
  // PROOF OF WORK (MINING ALGORITHM)
  // ============================================================================
  // Finds a number (proof/nonce) `p` such that SHA-256(lastProof + p) contains
  // 4 leading zeroes ('0000...').
  public proofOfWork(lastProof: number): number {
    let proof = 0;
    while (!this.validProof(lastProof, proof)) {
      proof++;
    }
    return proof;
  }

  // Validates the proof: does hash(lastProof, proof) contain 4 leading zeroes?
  public validProof(lastProof: number, proof: number): boolean {
    const guess = `${lastProof}${proof}`;
    const guessHash = crypto
      .createHash('sha256')
      .update(guess)
      .digest('hex');
    
    // Target difficulty: 4 leading zeroes
    return guessHash.substring(0, 4) === '0000';
  }

  // ============================================================================
  // P2P NODES REGISTRATION
  // ============================================================================
  // Adds a new sibling node to our list of neighbors
  // Example: nodeAddress: 'http://localhost:5002'
  public registerNode(nodeAddress: string): void {
    try {
      const url = new URL(nodeAddress);
      // Store the formatted address base (e.g. 'localhost:5002')
      this.nodes.add(url.origin);
    } catch {
      // Fallback for simple formats without protocol
      this.nodes.add(nodeAddress);
    }
  }

  // ============================================================================
  // CHAIN INTEGRITY VALIDATION
  // ============================================================================
  // Validates a given blockchain ledger: checks block hashes and links.
  public validChain(chain: Block[]): boolean {
    let lastBlock = chain[0];
    let currentIndex = 1;

    // Loop through the chain starting from the second block (after Genesis)
    while (currentIndex < chain.length) {
      const block = chain[currentIndex];

      // 1. Verify that the previousHash pointer matches the actual hash of the previous block
      if (block.previousHash !== this.hash(lastBlock)) {
        return false;
      }

      // 2. Verify that the Proof of Work was computed correctly
      if (!this.validProof(lastBlock.proof, block.proof)) {
        return false;
      }

      lastBlock = block;
      currentIndex++;
    }

    return true;
  }

  // ============================================================================
  // CONSENSUS RESOLUTION (LONGEST CHAIN RULE)
  // ============================================================================
  // Resolves conflicts by comparing our chain with all neighbor node chains.
  // We fetch their chains, validate them, and replace ours with the longest one.
  public async resolveConflicts(): Promise<boolean> {
    let newChain: Block[] | null = null;
    let maxLength = this.chain.length;

    // Fetch and evaluate chains from each registered neighbor node
    for (const node of this.nodes) {
      try {
        const response = await axios.get<{ chain: Block[]; length: number }>(
          `${node}/chain`,
          { timeout: 3000 } // Fail fast to avoid freezing the execution
        );

        const length = response.data.length;
        const chain = response.data.chain;

        // Check if the neighbor's chain is longer and cryptographically valid
        if (length > maxLength && this.validChain(chain)) {
          maxLength = length;
          newChain = chain;
        }
      } catch (error) {
        // Log connection issue but continue auditing other nodes
        console.warn(`⚠️ Could not reach node ${node} during consensus:`, (error as Error).message);
      }
    }

    // Replace our chain if a longer, valid chain is found
    if (newChain) {
      this.chain = newChain;
      return true; // Chain was replaced
    }

    return false; // Chain was NOT replaced (we are up-to-date)
  }
}
