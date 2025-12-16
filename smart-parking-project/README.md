# 🅿️ Smart Parking & EV Charging - Blockchain System

Système de stationnement intelligent et de recharge de véhicules électriques basé sur Hyperledger Fabric.

## 🎯 Objectif Principal

**Étudier l'impact de la taille et fréquence des blocs sur la performance du système blockchain.**

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Frontend Dashboard                            │
│  ┌─────────────┐  ┌─────────────────┐  ┌─────────────────┐          │
│  │ Experiment  │  │    Real-Time    │  │   Simulator     │          │
│  │  Dashboard  │  │  Visualization  │  │                 │          │
│  └─────────────┘  └─────────────────┘  └─────────────────┘          │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ WebSocket / REST API
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        Backend API                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐ │
│  │  Parking    │  │  Charging   │  │ Experiments │  │  Metrics    │ │
│  │  Service    │  │  Service    │  │  Service    │  │  Service    │ │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘ │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ Fabric Gateway
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  Hyperledger Fabric Network                          │
│  ┌─────────────┐                          ┌─────────────┐           │
│  │    Org1     │◄────── Channel ─────────►│    Org2     │           │
│  │   (Peer)    │     parkingchannel       │   (Peer)    │           │
│  └─────────────┘                          └─────────────┘           │
│         │                                        │                   │
│  ┌──────┴──────────────────────────────────────┴──────┐             │
│  │              Chaincodes                            │             │
│  │  ┌─────────────────┐  ┌──────────────────────┐    │             │
│  │  │ parkingContract │  │   chargingContract   │    │             │
│  │  │   (100 spots)   │  │    (50 stations)     │    │             │
│  │  └─────────────────┘  └──────────────────────┘    │             │
│  └────────────────────────────────────────────────────┘             │
└─────────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        AI Agent                                      │
│  ┌─────────────────┐  ┌────────────────────────┐                    │
│  │   Predictions   │  │   Recommendations      │                    │
│  │   - Availability│  │   - Blockchain Config  │                    │
│  │   - Performance │  │   - Parking Spots      │                    │
│  └─────────────────┘  └────────────────────────┘                    │
└─────────────────────────────────────────────────────────────────────┘
```

## 📦 Composants

### 1. Chaincodes (smart-parking-chaincode/)
- **parkingContract**: Gestion des 100 places de parking (4 zones)
- **chargingContract**: Gestion des 50 bornes de recharge

### 2. Backend API (smart-parking-project/backend-api/)
- API REST pour toutes les opérations
- WebSocket pour les mises à jour temps réel
- Service de métriques (TPS, latence, P50/P95/P99)
- Service d'expérimentation

### 3. Frontend Dashboard (smart-parking-project/frontend-dashboard/)
- **Expérimentation**: Configuration et suivi des expériences blockchain
- **Temps Réel**: Visualisation de l'état du parking
- **Simulateur**: Génération de trafic pour tests de charge

### 4. AI Agent (smart-parking-project/ai-agent/)
- Prédictions de disponibilité et performance
- Recommandations de configuration blockchain
- Analyse des résultats d'expériences

## 🚀 Démarrage Rapide

### Prérequis
- Docker & Docker Compose
- Node.js >= 16
- Hyperledger Fabric binaries

### 1. Démarrer le réseau Fabric
```bash
cd fabric-samples/test-network
./network.sh up createChannel -c parkingchannel
```

### 2. Déployer les chaincodes
```bash
# Parking Contract
./network.sh deployCC -ccn parkingContract \
  -ccp ~/smart-parking-blockchain/smart-parking-chaincode/parking-contract \
  -ccl javascript -c parkingchannel \
  -ccep "OR('Org1MSP.peer','Org2MSP.peer')"

# Charging Contract
./network.sh deployCC -ccn chargingContract \
  -ccp ~/smart-parking-blockchain/smart-parking-chaincode/charging-contract \
  -ccl javascript -c parkingchannel \
  -ccep "OR('Org1MSP.peer','Org2MSP.peer')"
```

### 3. Démarrer le Backend
```bash
cd smart-parking-project/backend-api
npm install
npm run dev
```

### 4. Démarrer le Frontend
```bash
cd smart-parking-project/frontend-dashboard
npm install
npm run dev
```

### 5. Démarrer l'AI Agent (optionnel)
```bash
cd smart-parking-project/ai-agent
npm install
npm run dev
```

## 📊 Expérimentation - Impact des Paramètres Blockchain

### Paramètres à tester:

| Paramètre | Description | Valeurs à tester |
|-----------|-------------|------------------|
| BatchTimeout | Temps max avant création bloc | 500ms, 1s, 2s, 5s |
| MaxMessageCount | Transactions max par bloc | 5, 10, 20, 50, 100 |
| AbsoluteMaxBytes | Taille max bloc | 256KB, 512KB, 1MB, 2MB |

### Métriques collectées:

- **TPS (Transactions Per Second)**: Débit du système
- **Latence**: Temps de réponse (moyenne, P50, P95, P99)
- **Taux de succès**: % de transactions réussies
- **Temps de bloc**: Temps moyen de création d'un bloc

### Protocole d'expérimentation:

1. **Baseline**: Mesurer les performances avec config par défaut
2. **Modifier un paramètre**: Changer un seul paramètre à la fois
3. **Test de charge**: Utiliser le simulateur pour générer du trafic
4. **Collecte métriques**: Enregistrer TPS, latence, etc.
5. **Analyse**: Comparer avec le baseline

## 🔗 Ports

| Service | Port |
|---------|------|
| Backend API | 3000 |
| WebSocket | 3001 |
| AI Agent | 3002 |
| Frontend | 5173 |

## 📚 Documentation

- [Backend API Documentation](smart-parking-project/backend-api/README.md)
- [Frontend Documentation](smart-parking-project/frontend-dashboard/README.md)
- [AI Agent Documentation](smart-parking-project/ai-agent/README.md)

## 👥 Auteur

Projet académique - Étude des performances blockchain

## 📄 Licence

MIT
