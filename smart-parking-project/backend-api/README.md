# Smart Parking & EV Charging Backend API

Backend API pour le système de stationnement intelligent basé sur Hyperledger Fabric.

## 🎯 Objectif Principal

**Étudier l'impact de la taille et fréquence des blocs sur la performance du système blockchain.**

## 🏗️ Architecture

```
backend-api/
├── src/
│   ├── config/          # Configuration
│   ├── controllers/     # REST controllers
│   ├── middleware/      # Express middleware
│   ├── routes/          # API routes
│   ├── services/        # Business logic & blockchain
│   └── utils/           # Utilities (logger)
├── .env                 # Environment variables
├── package.json         # Dependencies
└── README.md
```

## 📡 API Endpoints

### Parking
- `GET /api/parking/spots` - Get all parking spots
- `GET /api/parking/spots/:spotId` - Get spot details
- `POST /api/parking/spots/:spotId/reserve` - Reserve a spot
- `POST /api/parking/spots/:spotId/occupy` - Occupy a spot
- `POST /api/parking/spots/:spotId/liberate` - Free a spot
- `GET /api/parking/stats` - Get parking statistics

### Charging
- `GET /api/charging/stations` - Get all charging stations
- `GET /api/charging/stations/:stationId` - Get station details
- `POST /api/charging/stations/:stationId/start` - Start charging
- `POST /api/charging/stations/:stationId/stop` - Stop charging
- `GET /api/charging/stats` - Get charging statistics

### Experiments (Pour étude de performance)
- `GET /api/experiments` - Get all experiments
- `POST /api/experiments/start` - Start new experiment
- `POST /api/experiments/complete` - Complete experiment
- `GET /api/experiments/config` - Get blockchain config
- `POST /api/experiments/config` - Modify block parameters
- `POST /api/experiments/baseline` - Record baseline metrics

### Metrics
- `GET /api/metrics` - All metrics
- `GET /api/metrics/tps` - Transactions Per Second
- `GET /api/metrics/latency` - Latency metrics (avg, p50, p95, p99)
- `GET /api/metrics/throughput` - Throughput metrics
- `GET /api/metrics/prometheus` - Prometheus format

### Simulator
- `GET /api/simulator/status` - Simulator status
- `POST /api/simulator/start` - Start traffic simulation
- `POST /api/simulator/stop` - Stop simulation
- `POST /api/simulator/burst` - Generate burst of transactions
- `POST /api/simulator/config` - Update simulation config

## 🔌 WebSocket Events

Connect to `ws://localhost:3001` for real-time updates.

### Event Types:
- `parking.reserved` - Spot reserved
- `parking.occupied` - Spot occupied
- `parking.liberated` - Spot freed
- `charging.started` - Charging started
- `charging.stopped` - Charging stopped
- `metrics.update` - Real-time metrics (every second)
- `experiment.started` - Experiment started
- `experiment.completed` - Experiment completed
- `simulator.parkingEvent` - Simulated parking event
- `simulator.chargingEvent` - Simulated charging event

## 🚀 Installation

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your paths

# Start development server
npm run dev

# Start production server
npm start
```

## ⚙️ Configuration

Edit `.env` file:

```env
# Server
PORT=3000
WS_PORT=3001
NODE_ENV=development

# Fabric Network
NETWORK_PATH=/home/ntarik/smart-parking-blockchain/fabric-samples/test-network
CHANNEL_NAME=parkingchannel
PARKING_CHAINCODE=parkingContract
CHARGING_CHAINCODE=chargingContract
MSP_ID=Org1MSP
```

## 📊 Expérimentation - Impact de la taille des blocs

### Paramètres testables:
- **BatchTimeout**: Temps max avant création d'un bloc (ex: 500ms, 1s, 2s)
- **MaxMessageCount**: Nombre max de transactions par bloc (ex: 10, 50, 100)
- **AbsoluteMaxBytes**: Taille max d'un bloc (ex: 512KB, 1MB, 2MB)

### Métriques collectées:
- **TPS (Transactions Per Second)**: Débit du système
- **Latency**: Temps de réponse (moyenne, p50, p95, p99)
- **Block Time**: Temps moyen de création d'un bloc
- **Success Rate**: Taux de transactions réussies

### Exemple d'expérimentation:

```bash
# 1. Record baseline
curl -X POST http://localhost:3000/api/experiments/baseline

# 2. Start experiment
curl -X POST http://localhost:3000/api/experiments/start \
  -H "Content-Type: application/json" \
  -d '{"name": "Test BatchSize 10", "description": "Testing with 10 tx/block"}'

# 3. Start simulator
curl -X POST http://localhost:3000/api/simulator/start \
  -H "Content-Type: application/json" \
  -d '{"eventsPerSecond": 5, "duration": 60}'

# 4. Wait for simulation to complete...

# 5. Complete experiment
curl -X POST http://localhost:3000/api/experiments/complete
```

## 🔗 Prérequis

- Node.js >= 16
- Hyperledger Fabric test-network running
- parkingContract & chargingContract deployed on parkingchannel
