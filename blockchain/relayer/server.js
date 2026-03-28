const express = require('express');
const { ethers } = require('ethers');
const crypto = require('crypto');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());

// Hardhat / Blockchain Settings
const PROVIDER_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// ABI for ShieldVote (simplified example, should be loaded from hardhat artifacts)
const SHIELD_VOTE_ABI = [
    "function startElection(string[] memory _names) external",
    "function castVote(bytes32 _commitmentHash, uint256 _candidateId) external",
    "function getResults() external view returns (tuple(uint256 id, string name, uint256 voteCount)[] memory)",
    "function hasVoted(bytes32) public view returns (bool)"
];

let provider, wallet, contract;

async function initBlockchain() {
    console.log("Initializing Blockchain connection...");
    try {
        if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS === "ENTER_DEPLOYED_CONTRACT_ADDRESS_HERE") {
            throw new Error("CONTRACT_ADDRESS not set in .env. Please deploy the contract first.");
        }
        if (!PRIVATE_KEY) {
            throw new Error("PRIVATE_KEY not set in .env.");
        }

        provider = new ethers.JsonRpcProvider(PROVIDER_URL);
        
        // Check if provider is reachable
        const network = await provider.getNetwork();
        console.log(`Connected to network: ${network.name} (Chain ID: ${network.chainId})`);

        wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        contract = new ethers.Contract(CONTRACT_ADDRESS, SHIELD_VOTE_ABI, wallet);
        
        console.log("Relayer Wallet Address:", wallet.address);
        console.log("Relayer initialized successfully.");
    } catch (err) {
        console.error("❌ Blockchain Init Error:", err.message);
        console.error("Make sure your Hardhat node is running and the contract is deployed.");
        process.exit(1); // Exit if critical connection fails
    }
}

// Helper to generate anonymous commitment hash
function generateCommitment(voterId) {
    // We Salt it to prevent rainbow tables (secret should be stored in env)
    const salt = process.env.VOTER_SALT || "VoTeX-Secure-Salt-2026";
    return '0x' + crypto.createHash('sha256').update(voterId + salt).digest('hex');
}

/**
 * @api {post} /vote Cast a vote
 * @body { voter_id, candidate_id }
 */
app.post('/api/vote', async (req, res) => {
    const { voter_id, candidate_id } = req.body;
    
    if (!voter_id || !candidate_id) {
        return res.status(400).json({ error: "Missing voter_id or candidate_id" });
    }

    try {
        // 1. Generate commitment hash (Anonymous ID)
        const commitmentHash = generateCommitment(voter_id);

        // 2. Interact with Smart Contract
        console.log(`Casting vote for candidate ${candidate_id} with hash ${commitmentHash}`);
        
        const tx = await contract.castVote(commitmentHash, candidate_id);
        const receipt = await tx.wait(); // Wait for mining

        res.json({
            status: "Success",
            message: "Vote permanently recorded on Blockchain!",
            transaction_hash: receipt.hash,
            commitment_hash: commitmentHash
        });

    } catch (err) {
        console.error("Vote Error:", err.message);
        res.status(500).json({ error: "Blockchain Transaction Failed", detail: err.message });
    }
});

/**
 * @api {get} /results Get real-time standings
 */
app.get('/api/results', async (req, res) => {
    try {
        const results = await contract.getResults();
        const formatted = results.map(r => ({
            id: Number(r.id),
            name: r.name,
            votes: Number(r.voteCount)
        }));
        res.json(formatted);
    } catch (err) {
        res.status(500).json({ error: "Could not fetch results" });
    }
});

/**
 * @api {get} /status Check if already voted
 */
app.get('/api/status/:voterId', async (req, res) => {
    try {
        const hash = generateCommitment(req.params.voterId);
        const voted = await contract.hasVoted(hash);
        res.json({ voter_id: req.params.voterId, has_voted: voted });
    } catch (err) {
        res.status(500).json({ error: "Status check failed" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
    console.log(`🚀 Relayer Server running on port ${PORT}`);
    await initBlockchain(); 
});
