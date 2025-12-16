# Smart Parking AI Agent

Agent IA pour les prédictions et recommandations du système de stationnement intelligent.

## 🎯 Fonctionnalités

### Prédictions
- **Disponibilité parking**: Prédiction du taux d'occupation par zone
- **Performance système**: Estimation de la latence en fonction du TPS

### Recommandations
- **Configuration blockchain**: Recommandation des paramètres optimaux
- **Place de parking**: Suggestion de la meilleure place disponible
- **Borne de recharge**: Recommandation de la borne optimale

### Analyse
- **Résultats d'expérience**: Analyse des performances
- **Comparaison de configurations**: Identification de la meilleure config
- **Insights**: Génération d'insights à partir des données collectées

## 🚀 Installation

```bash
npm install
npm run dev
```

## 📡 API Endpoints

### Prédictions
- `GET /api/predictions/parking?zone=A` - Prédiction disponibilité
- `GET /api/predictions/performance?tps=10` - Prédiction performance

### Recommandations
- `GET /api/recommendations/blockchain?targetTps=10&maxLatency=500`
- `GET /api/recommendations/parking`

### Analyse
- `POST /api/analysis/experiment` - Analyser une expérience
- `POST /api/analysis/compare-configs` - Comparer configurations
- `GET /api/insights` - Obtenir des insights

## 🔧 Configuration

Éditez le fichier `.env`:

```env
BACKEND_URL=http://localhost:3000
WS_URL=ws://localhost:3001
PORT=3002
OPENAI_API_KEY=your_key  # Optionnel pour IA avancée
```

## 📊 Profils de Configuration

| Profil | BatchTimeout | MaxMessages | Cas d'usage |
|--------|-------------|-------------|-------------|
| Low Latency | 500ms | 5 | Applications temps réel |
| Balanced | 2s | 10 | Usage général |
| High Throughput | 5s | 50 | Batch processing |
| Burst Capable | 1s | 100 | Pics de charge |

## 🔗 Intégration

L'agent se connecte automatiquement au backend via WebSocket pour collecter les métriques en temps réel et améliorer ses prédictions.
