#!/bin/bash

# =============================================================================
# Script de lancement rapide des expérimentations
# Usage: ./quick-experiment.sh [nombre_de_configs]
# =============================================================================

cd "$(dirname "$0")/.."

NUM_CONFIGS=${1:-3}  # Par défaut 3 configs
BACKEND_URL="http://localhost:3000/api"

echo "🔬 Expérimentation rapide - $NUM_CONFIGS configurations"
echo ""

# Vérifier le backend
if ! curl -s "$BACKEND_URL/health" > /dev/null; then
    echo "❌ Backend non disponible. Démarrez-le d'abord."
    exit 1
fi

# Configurations simplifiées
CONFIGS=(
    "1:10"
    "2:10"
    "5:10"
)

# Limiter au nombre demandé
CONFIGS=("${CONFIGS[@]:0:$NUM_CONFIGS}")

for config in "${CONFIGS[@]}"; do
    batch_timeout=$(echo $config | cut -d: -f1)
    max_msg=$(echo $config | cut -d: -f2)
    
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📋 Test: BatchTimeout=${batch_timeout}s, MaxMsg=${max_msg}"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    
    # Reset
    curl -s -X POST "$BACKEND_URL/metrics/reset" > /dev/null
    curl -s -X POST "$BACKEND_URL/simulator/reset" > /dev/null
    sleep 1
    
    # Config
    curl -s -X POST "$BACKEND_URL/experiments/config" \
        -H "Content-Type: application/json" \
        -d "{\"batchTimeout\": \"${batch_timeout}s\", \"maxMessageCount\": $max_msg}" > /dev/null
    sleep 1
    
    # Test (15 secondes à 5 evt/s)
    echo "🚀 Démarrage du test (15s)..."
    curl -s -X POST "$BACKEND_URL/simulator/start" \
        -H "Content-Type: application/json" \
        -d '{"eventsPerSecond": 5, "duration": 15, "parkingProbability": 0.7}' > /dev/null
    
    # Collecter pendant le test
    for i in 1 2 3; do
        sleep 5
        result=$(curl -s "$BACKEND_URL/metrics" | jq -r '.data.blockchain')
        tps=$(echo $result | jq -r '.tps // .currentTps // 0')
        latency=$(echo $result | jq -r '.averageLatency // .avgLatency // 0')
        echo "   📊 t=${i}0s - TPS: $tps, Latence: ${latency}ms"
    done
    
    sleep 3
    curl -s -X POST "$BACKEND_URL/simulator/stop" > /dev/null
    
    # Résultat final
    result=$(curl -s "$BACKEND_URL/metrics" | jq -r '.data.blockchain')
    echo ""
    echo "✅ Résultat final:"
    echo "   TPS: $(echo $result | jq -r '.tps // .currentTps // 0')"
    echo "   Latence: $(echo $result | jq -r '.averageLatency // .avgLatency // 0')ms"
    echo "   Total TX: $(echo $result | jq -r '.totalTransactions // 0')"
    echo "   Succès: $(echo $result | jq -r '.successRate // 100')%"
    echo ""
    
    sleep 3
done

echo "🎉 Expérimentations terminées!"
