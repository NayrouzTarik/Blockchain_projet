# 🅿️ Smart Parking Blockchain Project

A decentralized application (DApp) for managing smart parking and EV charging stations, built with **Hyperledger Fabric**, **Node.js**, and **Next.js**.

<div align="center">

![Status](https://img.shields.io/badge/Status-Active-success)
![Blockchain](https://img.shields.io/badge/Blockchain-Hyperledger%20Fabric%202.x-blue)
![Frontend](https://img.shields.io/badge/Frontend-Next.js-black)

</div>

## ✨ Features

- **Real-time Parking Management**: Visualize 100 parking spots across 4 zones (A, B, C, D)
- **Blockchain Security**: All transactions (reserve, occupy, depart) are immutable and recorded on Hyperledger Fabric
- **EV Charging Integration**: specialized spots for Electric Vehicles with auto-charging sessions
- **Penalty System**: Automatic detection of penalties (e.g., non-EV car in EV spot = x3 price)
- **Role Simulation**: Simulate User and Agent actions properly securely

## 🏗️ Architecture

- **Blockchain Layer**: `fabric-samples/test-network`
  - 2 Organizations (Org1, Org2)
  - Custom Chaincode: `smartparking` (v2.0)
- **Smart Contracts**: `smart-parking-chaincode`
  - Written in Node.js
  - Handles reservation logic, pricing, and access control
- **Backend API**: `smart-parking-project/backend-api`
  - Express.js REST API
  - Fabric SDK integration
- **Frontend**: `smart-parking-project/frontend-dashboard`
  - Next.js & React
  - Real-time interaction with the blockchain

## 🚀 Quick Start

### Prerequisites
- **WSL2** (Ubuntu 20.04/22.04 recommended on Windows)
- **Docker Desktop** (configured to use WSL2 backend)
- **Node.js** (v18+) and **NPM**
- **Hyperledger Fabric Binaries** (included in `fabric-samples/bin`)

### 1. Setup & Blockchain Deployment
We provide a comprehensive script to build the entire network from scratch.

```bash
# 1. Navigate to test network
cd fabric-samples/test-network

# 2. Run the rebuild script
chmod +x rebuild-network.sh
./rebuild-network.sh
```
> ⏳ **Note**: This takes 3-5 minutes. It will:
> - Tear down any existing Docker containers
> - Generate crypto material
> - Create channel `parkingchannel`
> - Deploy `smartparking` chaincode (v2.0)
> - Initialize the ledger with 100 spots

### 2. Start Backend API
```bash
cd smart-parking-project/backend-api

# Install dependencies
npm install

# Start server
npm run dev
```
Server will start on `http://localhost:3000`.

### 3. Start Frontend Dashboard
```bash
cd smart-parking-project/frontend-dashboard

# Install dependencies
npm install

# Start development server
npm run dev
```
Open `http://localhost:5173` in your browser.

## 🧪 Simulation Guide

Use the dashboard to simulate the full parking lifecycle:

1. **Reserve** (`Réserver`): Select an available spot (Green) and reserve it.
2. **Arrive** (`Arrivée`): Confirm arrival. You can simulate an EV or Normal vehicle.
   - *Try parking a Normal car in an EV spot to see the penalty system!*
3. **Depart** (`Départ`): End the session and see the final cost calculation on-chain.
4. **Report Violation** (`Signaler Mal Garé`): Flag a car as illegally parked.

## 🔧 Troubleshooting

- **"Expected 2 parameters" Error**: This codebase uses a custom JSON encoding for the `occupySpot` function to handle Fabric parameter limitations. The backend handles this automatically.
- **Chaincode Caching**: The `rebuild-network.sh` script assigns a unique package ID. If you modify chaincode, use this script to redeploy clean.
