"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const Blockchain_1 = require("./models/Blockchain");
// Load environment configurations (e.g. PORT=5001)
dotenv_1.default.config();
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Instantiate the core blockchain ledger engine
const bitcoin = new Blockchain_1.Blockchain();
// ============================================================================
// 1. GET FULL BLOCKCHAIN HISTORY
// ============================================================================
// URL: GET /chain
// Description: Returns the complete cryptographic ledger history and block count.
app.get('/chain', (req, res) => {
    return res.json({
        chain: bitcoin.chain,
        length: bitcoin.chain.length,
    });
});
// ============================================================================
// 2. SUBMIT TRANSACTION TO PENDING POOL
// ============================================================================
// URL: POST /transactions/new
// Description: Accepts details of ticket registration, validation, or cancellation
// and queues it inside the pool of pending transactions.
app.post('/transactions/new', (req, res) => {
    const { type, ticketId, eventId, seatId, holderName } = req.body;
    // Basic request body validation
    if (!type || !ticketId || !eventId || !seatId || !holderName) {
        return res.status(400).json({ error: 'Missing transaction attributes' });
    }
    // Add transaction to blockchain transaction pool
    const targetBlockIndex = bitcoin.addTransaction(type, ticketId, eventId, seatId, holderName);
    return res.status(201).json({
        message: `Transaction queued. It will be recorded inside Block #${targetBlockIndex}`,
    });
});
// ============================================================================
// 3. MINE A BLOCK (SEAL PENDING TRANSACTIONS)
// ============================================================================
// URL: GET /mine
// Description: Solves the Proof-of-Work puzzle, packages pending transactions,
// hashes the block, and appends it to the chain.
app.get('/mine', (req, res) => {
    const lastBlock = bitcoin.lastBlock();
    const lastProof = lastBlock.proof;
    console.log('⛏️ Solving Proof-of-Work difficulty target...');
    // Solve the puzzle: find nonce `proof` such that hash(lastProof, proof) starts with '0000'
    const startMiningTime = Date.now();
    const proof = bitcoin.proofOfWork(lastProof);
    const timeElapsed = Date.now() - startMiningTime;
    console.log(`⛏️ Mining complete! Nonce solved: ${proof} in ${timeElapsed}ms`);
    // Compute the previous block hash signature
    const previousHash = bitcoin.hash(lastBlock);
    // Append block containing current transactions to the chain
    const newlyMinedBlock = bitcoin.createBlock(proof, previousHash);
    return res.json({
        message: 'Block successfully mined and written to ledger!',
        index: newlyMinedBlock.index,
        transactions: newlyMinedBlock.transactions,
        proof: newlyMinedBlock.proof,
        previousHash: newlyMinedBlock.previousHash,
        hash: newlyMinedBlock.hash,
        time_elapsed_ms: timeElapsed,
    });
});
// ============================================================================
// 4. P2P NODES REGISTRATION
// ============================================================================
// URL: POST /nodes/register
// Description: Registers sibling node servers in our peer network list.
// Body format: { nodes: ["http://localhost:5002", "http://localhost:5003"] }
app.post('/nodes/register', (req, res) => {
    const { nodes } = req.body;
    if (!nodes || !Array.isArray(nodes)) {
        return res.status(400).json({ error: 'Nodes array is required' });
    }
    // Iterate and register neighbor nodes
    for (const node of nodes) {
        bitcoin.registerNode(node);
    }
    return res.json({
        message: `${nodes.length} nodes successfully registered`,
        total_nodes: Array.from(bitcoin.nodes),
    });
});
// ============================================================================
// 5. NODE CONSENSUS / RESOLVE CONFLICTS
// ============================================================================
// URL: GET /nodes/resolve
// Description: Audits sibling nodes, replacing current chain if a longer, valid
// peer ledger exists. Ensures node synchronization.
app.get('/nodes/resolve', async (req, res) => {
    console.log('🔄 Performing peer consensus checks...');
    const replaced = await bitcoin.resolveConflicts();
    if (replaced) {
        return res.json({
            message: 'Our chain was replaced by a longer, valid peer ledger.',
            chain: bitcoin.chain,
        });
    }
    else {
        return res.json({
            message: 'Our chain is synchronized and authoritative.',
            chain: bitcoin.chain,
        });
    }
});
// ============================================================================
// HTTP LISTEN
// ============================================================================
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`🚀 Blockchain Node listening on http://localhost:${PORT}`);
    console.log(`🚀 API endpoints: /chain, /transactions/new, /mine, /nodes/resolve`);
});
