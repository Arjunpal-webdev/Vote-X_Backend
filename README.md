# 🛸 VoTe-X (SHIELD-VOTE) Backend

A sophisticated, decentralized e-voting backend combining **Edge AI Security** with **Ethereum Blockchain Immutability**. Designed specifically for high-security mobile voting applications.

---

## 🏗️ Architecture Overview

VoTe-X uses a dual-backend strategy to separate **Personal Identity** from **Voting Data**:

1.  **Identity Engine (FastAPI)**: 
    *   **Voter Auth**: Validates credentials against a local SQLite database.
    *   **OTP Verification**: 2-Factor Authentication for device ownership.
    *   **Face Verification**: Uses `LBPHFaceRecognizer` and OpenCV for real-time liveness and identity checks.
2.  **Blockchain Relayer (Node.js)**: 
    *   **Anonymity**: Hashes the `voterId` with a secure salt before submission to the chain.
    *   **Smart Contract**: Implements "Silent Override" logic, allowing voters to change their minds (only the latest vote is recorded) while preventing double-voting.
    *   **Real-time Results**: Fetches aggregated standings directly from the blockchain state.

---

## 🚀 Quick Start

### 1. Prerequisites
*   Node.js (v18+) & NPM
*   Python (3.9+)
*   Hardhat (`npx hardhat`)

### 2. Setup Components

#### Step A: Blockchain & Relayer
```bash
# Terminal 1: Start local node
npm run node

# Terminal 2: Deploy contract
npm run deploy

# Note the contract address and update blockchain/.env. Copy blockchain/.env.example to .env
npm run relayer
```

#### Step B: Identity Service
```bash
# Terminal 3: Setup & Run
cd identity
pip install -r requirements.txt
python main.py
```

---

## 📡 API Documentation (Mobile App)

### Identity Service (`:8000`)
| Endpoint | Method | Params | Description |
| :--- | :---: | :--- | :--- |
| `/login` | `POST` | `voter_id`, `mobile` | Authenticates and triggers OTP. |
| `/verify-otp` | `POST` | `voter_id`, `otp` | Validates the OTP. |
| `/verify-face` | `POST` | `voter_id`, `image` | Performs AI face & liveness check. |
| `/voters` | `GET` | - | *Debug only*: Lists registered voters. |

### Blockchain Relayer (`:3000`)
| Endpoint | Method | Params | Description |
| :--- | :---: | :--- | :--- |
| `/api/vote` | `POST` | `voter_id`, `candidate_id` | Casts/Updates an anonymous vote. |
| `/api/results` | `GET` | - | Returns real-time standings. |
| `/api/status/:voter_id` | `GET` | `voter_id` | Checks if the user has participated. |

---

## 🛠️ Tech Stack
*   **Smart Contracts**: Solidity (v0.8.20), Hardhat Framework
*   **Relayer**: Node.js, Express, Ethers.js
*   **Security Service**: FastAPI, SQLite, OpenCV, MediaPipe
*   **Security Pattern**: Deterministic Commitment Hashes (SHA-256)

---

## 📜 License
This project is licensed under the MIT License. Created for secure, decentralized democratic processes.
