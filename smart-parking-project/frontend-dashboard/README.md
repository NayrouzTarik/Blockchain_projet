# Smart Parking Dashboard - Frontend

Dashboard React pour la visualisation et l'expérimentation du système de stationnement intelligent blockchain.

## 🎯 Objectif

**Étudier l'impact de la taille et fréquence des blocs sur la performance du système blockchain.**

## 📱 Pages

### 1. Dashboard d'Expérimentation (`/`)
- Configuration des paramètres blockchain (batch size, timeout)
- Démarrage/arrêt des expériences
- Visualisation en temps réel des métriques (TPS, latence)
- Historique des expériences
- Export des résultats

### 2. Visualisation Temps Réel (`/realtime`)
- Grille des places de parking par zone
- État des bornes de recharge
- Feed d'événements en direct
- Statistiques globales

### 3. Simulateur (`/simulator`)
- Configuration du trafic (événements/seconde)
- Mode continu ou burst
- Graphiques de performance en temps réel
- Métriques détaillées (P50, P95, P99)

## 🛠️ Technologies

- **React 18** - UI Framework
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **Recharts** - Graphiques
- **Zustand** - State management
- **WebSocket** - Real-time updates

## 🚀 Installation

```bash
# Installation des dépendances
npm install

# Développement
npm run dev

# Build production
npm run build

# Preview production build
npm run preview
```

## ⚙️ Configuration

Le frontend se connecte automatiquement au backend via:
- API REST: `http://localhost:3000/api`
- WebSocket: `ws://localhost:3001`

Modifiez `vite.config.js` pour changer le proxy si nécessaire.

## 📊 Connexion WebSocket

Le dashboard reçoit des mises à jour en temps réel via WebSocket:

```javascript
// Events reçus
metrics.update     // Métriques toutes les secondes
parking.*         // Événements parking
charging.*        // Événements recharge
simulator.*       // Événements simulateur
experiment.*      // Événements expériences
```

## 🎨 Structure

```
src/
├── components/
│   └── Layout.jsx         # Layout principal avec sidebar
├── hooks/
│   └── useWebSocket.js    # Hook WebSocket
├── pages/
│   ├── ExperimentDashboard.jsx   # Page expérimentation
│   ├── RealTimeVisualization.jsx # Page visualisation
│   └── Simulator.jsx             # Page simulateur
├── services/
│   └── api.js             # API calls
├── store/
│   └── useStore.js        # Zustand store
├── App.jsx
├── main.jsx
└── index.css
```

## 📈 Métriques Affichées

- **TPS (Transactions Per Second)**: Débit du système
- **Latence**: Temps de réponse moyen
- **P50/P95/P99**: Percentiles de latence
- **Taux de succès**: % de transactions réussies
- **État des places**: Disponible, Réservé, Occupé, Mal Garé

## 🔗 Prérequis

- Node.js >= 16
- Backend API en cours d'exécution (port 3000)
- WebSocket Server (port 3001)
