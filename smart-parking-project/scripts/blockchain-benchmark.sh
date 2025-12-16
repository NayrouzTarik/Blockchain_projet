#!/bin/bash

# =============================================================================
# Blockchain Benchmark Script
# Étudie l'impact de la taille et fréquence des blocs sur la performance
# Résultats stockés dans experiments.json
# =============================================================================

BACKEND_URL="http://localhost:3000/api"
OUTPUT_DIR="/home/ntarik/smart-parking-blockchain/smart-parking-project/frontend-dashboard/public"
OUTPUT_FILE="$OUTPUT_DIR/experiments.json"

# Configurations à tester
# Format: "batchTimeout:maxMessageCount"
CONFIGS=(
    "1:10"
    "1:20"
    "1:50"
    "2:10"
    "2:20"
    "2:50"
    "5:10"
    "5:20"
    "5:50"
)

# Paramètres de test
EVENTS_PER_SECOND=10
TEST_DURATION=30

echo "🔬 Benchmark Blockchain - Impact taille/fréquence des blocs"
echo "============================================================"

# Vérifier backend
if ! curl -s "$BACKEND_URL/health" > /dev/null 2>&1; then
    echo "❌ Backend non disponible sur $BACKEND_URL"
    exit 1
fi

# Initialiser le fichier JSON
mkdir -p "$OUTPUT_DIR"
echo '{"experiments": [], "metadata": {"date": "'$(date -Iseconds)'", "eventsPerSecond": '$EVENTS_PER_SECOND', "testDuration": '$TEST_DURATION'}}' > "$OUTPUT_FILE"

echo ""
echo "📊 Configurations à tester: ${#CONFIGS[@]}"
echo ""

for config in "${CONFIGS[@]}"; do
    batch_timeout=$(echo $config | cut -d: -f1)
    max_msg=$(echo $config | cut -d: -f2)
    
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "⚙️  BatchTimeout: ${batch_timeout}s | MaxMessageCount: ${max_msg}"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    
    # 1. Reset métriques
    curl -s -X POST "$BACKEND_URL/metrics/reset" > /dev/null
    curl -s -X POST "$BACKEND_URL/simulator/reset" > /dev/null
    sleep 2
    
    # 2. Appliquer la config
    curl -s -X POST "$BACKEND_URL/experiments/config" \
        -H "Content-Type: application/json" \
        -d "{\"batchTimeout\": \"${batch_timeout}s\", \"maxMessageCount\": $max_msg}" > /dev/null
    sleep 1
    
    # 3. Lancer le test
    echo "🚀 Test en cours (${TEST_DURATION}s)..."
    curl -s -X POST "$BACKEND_URL/simulator/start" \
        -H "Content-Type: application/json" \
        -d "{\"eventsPerSecond\": $EVENTS_PER_SECOND, \"duration\": $TEST_DURATION, \"parkingProbability\": 0.7}" > /dev/null
    
    # Attendre la fin
    sleep $((TEST_DURATION + 5))
    curl -s -X POST "$BACKEND_URL/simulator/stop" > /dev/null
    sleep 2
    
    # 4. Collecter les résultats
    metrics=$(curl -s "$BACKEND_URL/metrics")
    
    tps=$(echo $metrics | jq -r '.data.blockchain.tps // .data.blockchain.currentTps // 0')
    latency=$(echo $metrics | jq -r '.data.blockchain.averageLatency // .data.blockchain.avgLatency // 0')
    p95=$(echo $metrics | jq -r '.data.blockchain.p95Latency // 0')
    p99=$(echo $metrics | jq -r '.data.blockchain.p99Latency // 0')
    total_tx=$(echo $metrics | jq -r '.data.blockchain.totalTransactions // 0')
    success_tx=$(echo $metrics | jq -r '.data.blockchain.successfulTransactions // 0')
    failed_tx=$(echo $metrics | jq -r '.data.blockchain.failedTransactions // 0')
    success_rate=$(echo $metrics | jq -r '.data.blockchain.successRate // 100')
    
    echo "✅ Résultats: TPS=$tps, Latence=${latency}ms, Succès=${success_rate}%"
    
    # 5. Ajouter au JSON
    experiment=$(cat <<EOF
{
    "blockSize": $max_msg,
    "blockInterval": "${batch_timeout}s",
    "blockIntervalMs": $((batch_timeout * 1000)),
    "maxMessageCount": $max_msg,
    "tps": $tps,
    "latencyMs": $latency,
    "p95Latency": $p95,
    "p99Latency": $p99,
    "totalTransactions": $total_tx,
    "successfulTransactions": $success_tx,
    "failedTransactions": $failed_tx,
    "successRate": $success_rate
}
EOF
)
    
    # Ajouter l'expérience au fichier
    jq --argjson exp "$experiment" '.experiments += [$exp]' "$OUTPUT_FILE" > "${OUTPUT_FILE}.tmp" \
        && mv "${OUTPUT_FILE}.tmp" "$OUTPUT_FILE"
    
    echo ""
    sleep 3
done

echo "============================================================"
echo "✅ Benchmark terminé!"
echo "📁 Résultats: $OUTPUT_FILE"
echo "============================================================"

# Afficher un résumé
echo ""
echo "📊 Résumé des résultats:"
jq -r '.experiments[] | "BlockInterval: \(.blockInterval) | BlockSize: \(.blockSize) | TPS: \(.tps) | Latence: \(.latencyMs)ms"' "$OUTPUT_FILE"
