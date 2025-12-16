#!/bin/bash

# =============================================================================
# Script d'Expérimentation Automatisé - Smart Parking Blockchain
# =============================================================================
# Ce script exécute automatiquement plusieurs configurations de blockchain
# et collecte les métriques de performance pour étude comparative
# =============================================================================

set -e

# Configuration
FABRIC_PATH="/home/ntarik/smart-parking-blockchain/fabric-samples/test-network"
BACKEND_URL="http://localhost:3000"
RESULTS_DIR="/home/ntarik/smart-parking-blockchain/smart-parking-project/experiments"
CHANNEL_NAME="parkingchannel"

# Configurations à tester (BatchTimeout en secondes, MaxMessageCount)
# Format: "BatchTimeout:MaxMessageCount:TestName"
CONFIGS=(
    "1:5:fast-small"
    "1:10:fast-medium"
    "1:20:fast-large"
    "2:5:normal-small"
    "2:10:normal-medium"
    "2:20:normal-large"
    "5:10:slow-medium"
    "5:50:slow-large"
)

# Paramètres de test
EVENTS_PER_SECOND=5
TEST_DURATION=60  # secondes
WARMUP_DURATION=10  # secondes

# Couleurs pour output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Créer le dossier de résultats
mkdir -p "$RESULTS_DIR"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
EXPERIMENT_DIR="$RESULTS_DIR/experiment_$TIMESTAMP"
mkdir -p "$EXPERIMENT_DIR"

echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}  🔬 EXPÉRIMENTATION BLOCKCHAIN AUTOMATISÉE${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""
echo -e "${YELLOW}📁 Résultats sauvegardés dans: $EXPERIMENT_DIR${NC}"
echo -e "${YELLOW}📊 Configurations à tester: ${#CONFIGS[@]}${NC}"
echo ""

# Fichier de résultats global
RESULTS_FILE="$EXPERIMENT_DIR/results.json"
echo '{"experiments": [], "timestamp": "'$TIMESTAMP'", "parameters": {"eventsPerSecond": '$EVENTS_PER_SECOND', "testDuration": '$TEST_DURATION'}}' > "$RESULTS_FILE"

# Fonction pour attendre que le backend soit prêt
wait_for_backend() {
    echo -e "${YELLOW}⏳ Attente du backend...${NC}"
    for i in {1..30}; do
        if curl -s "$BACKEND_URL/api/health" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ Backend prêt${NC}"
            return 0
        fi
        sleep 1
    done
    echo -e "${RED}❌ Backend non disponible${NC}"
    return 1
}

# Fonction pour réinitialiser les métriques
reset_metrics() {
    curl -s -X POST "$BACKEND_URL/api/metrics/reset" > /dev/null
    curl -s -X POST "$BACKEND_URL/api/simulator/reset" > /dev/null
    echo -e "${GREEN}✅ Métriques réinitialisées${NC}"
}

# Fonction pour démarrer le simulateur
start_simulator() {
    local eps=$1
    local duration=$2
    local parking_prob=$3
    
    echo -e "${YELLOW}🚗 Démarrage simulateur: $eps evt/s, durée: ${duration}s${NC}"
    
    curl -s -X POST "$BACKEND_URL/api/simulator/start" \
        -H "Content-Type: application/json" \
        -d "{\"eventsPerSecond\": $eps, \"parkingProbability\": $parking_prob, \"duration\": $duration}" > /dev/null
}

# Fonction pour arrêter le simulateur
stop_simulator() {
    curl -s -X POST "$BACKEND_URL/api/simulator/stop" > /dev/null
    echo -e "${GREEN}✅ Simulateur arrêté${NC}"
}

# Fonction pour collecter les métriques
collect_metrics() {
    curl -s "$BACKEND_URL/api/metrics" | jq '.data'
}

# Fonction pour collecter les stats du simulateur
collect_simulator_stats() {
    curl -s "$BACKEND_URL/api/simulator/stats" | jq '.data'
}

# Fonction pour modifier la configuration blockchain (simulation)
# Note: Pour une vraie modification, il faudrait utiliser configtxlator
modify_blockchain_config() {
    local batch_timeout=$1
    local max_message_count=$2
    
    echo -e "${YELLOW}⚙️ Configuration blockchain: BatchTimeout=${batch_timeout}s, MaxMessageCount=${max_message_count}${NC}"
    
    # Appel API pour enregistrer la config (même si simulée)
    curl -s -X POST "$BACKEND_URL/api/experiments/config" \
        -H "Content-Type: application/json" \
        -d "{\"batchTimeout\": \"${batch_timeout}s\", \"maxMessageCount\": $max_message_count}" > /dev/null
}

# Fonction principale d'exécution d'un test
run_experiment() {
    local config=$1
    local batch_timeout=$(echo $config | cut -d: -f1)
    local max_message_count=$(echo $config | cut -d: -f2)
    local test_name=$(echo $config | cut -d: -f3)
    
    echo ""
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}📋 TEST: $test_name${NC}"
    echo -e "${BLUE}   BatchTimeout: ${batch_timeout}s | MaxMessageCount: $max_message_count${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    
    # 1. Réinitialiser
    reset_metrics
    sleep 2
    
    # 2. Appliquer la configuration
    modify_blockchain_config $batch_timeout $max_message_count
    sleep 2
    
    # 3. Phase de warmup
    echo -e "${YELLOW}🔥 Phase de warmup (${WARMUP_DURATION}s)...${NC}"
    start_simulator 2 $WARMUP_DURATION 0.7
    sleep $((WARMUP_DURATION + 5))
    reset_metrics
    sleep 2
    
    # 4. Test principal
    echo -e "${YELLOW}🚀 Test principal (${TEST_DURATION}s à ${EVENTS_PER_SECOND} evt/s)...${NC}"
    local start_time=$(date +%s)
    start_simulator $EVENTS_PER_SECOND $TEST_DURATION 0.7
    
    # Collecter des métriques pendant le test
    local metrics_file="$EXPERIMENT_DIR/${test_name}_metrics.json"
    echo '{"samples": []}' > "$metrics_file"
    
    for i in $(seq 1 $((TEST_DURATION / 5))); do
        sleep 5
        local sample=$(collect_metrics)
        local current_time=$(($(date +%s) - start_time))
        echo -e "${GREEN}  📊 t=${current_time}s - TPS: $(echo $sample | jq -r '.tps // 0'), Latence: $(echo $sample | jq -r '.averageLatency // 0')ms${NC}"
        
        # Ajouter l'échantillon au fichier
        jq --arg time "$current_time" --argjson sample "$sample" \
            '.samples += [{"time": ($time | tonumber), "metrics": $sample}]' \
            "$metrics_file" > "${metrics_file}.tmp" && mv "${metrics_file}.tmp" "$metrics_file"
    done
    
    # Attendre la fin
    sleep 10
    stop_simulator
    sleep 3
    
    # 5. Collecter les résultats finaux
    echo -e "${YELLOW}📈 Collecte des résultats finaux...${NC}"
    local final_metrics=$(collect_metrics)
    local simulator_stats=$(collect_simulator_stats)
    
    # Extraire les valeurs
    local tps=$(echo $final_metrics | jq -r '.tps // 0')
    local avg_latency=$(echo $final_metrics | jq -r '.averageLatency // 0')
    local p50_latency=$(echo $final_metrics | jq -r '.p50Latency // 0')
    local p95_latency=$(echo $final_metrics | jq -r '.p95Latency // 0')
    local p99_latency=$(echo $final_metrics | jq -r '.p99Latency // 0')
    local total_tx=$(echo $final_metrics | jq -r '.totalTransactions // 0')
    local success_tx=$(echo $final_metrics | jq -r '.successfulTransactions // 0')
    local failed_tx=$(echo $final_metrics | jq -r '.failedTransactions // 0')
    local success_rate=$(echo $final_metrics | jq -r '.successRate // 100')
    
    # Afficher le résumé
    echo ""
    echo -e "${GREEN}📊 RÉSULTATS - $test_name${NC}"
    echo -e "   TPS moyen:       $tps"
    echo -e "   Latence moyenne: ${avg_latency}ms"
    echo -e "   Latence P95:     ${p95_latency}ms"
    echo -e "   Latence P99:     ${p99_latency}ms"
    echo -e "   Total TX:        $total_tx"
    echo -e "   Succès:          $success_tx (${success_rate}%)"
    echo -e "   Échecs:          $failed_tx"
    
    # Sauvegarder dans le fichier de résultats global
    local experiment_result=$(cat <<EOF
{
    "name": "$test_name",
    "config": {
        "batchTimeout": "$batch_timeout",
        "maxMessageCount": $max_message_count
    },
    "results": {
        "tps": $tps,
        "averageLatency": $avg_latency,
        "p50Latency": $p50_latency,
        "p95Latency": $p95_latency,
        "p99Latency": $p99_latency,
        "totalTransactions": $total_tx,
        "successfulTransactions": $success_tx,
        "failedTransactions": $failed_tx,
        "successRate": $success_rate
    },
    "duration": $TEST_DURATION,
    "eventsPerSecond": $EVENTS_PER_SECOND
}
EOF
)
    
    # Ajouter au fichier global
    jq --argjson exp "$experiment_result" '.experiments += [$exp]' "$RESULTS_FILE" > "${RESULTS_FILE}.tmp" \
        && mv "${RESULTS_FILE}.tmp" "$RESULTS_FILE"
    
    echo -e "${GREEN}✅ Test $test_name terminé${NC}"
}

# Générer le rapport HTML
generate_html_report() {
    local report_file="$EXPERIMENT_DIR/report.html"
    
    echo -e "${YELLOW}📄 Génération du rapport HTML...${NC}"
    
    cat > "$report_file" << 'HTMLEOF'
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rapport d'Expérimentation Blockchain</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: #0f172a; color: #e2e8f0; padding: 20px; }
        h1 { color: #38bdf8; margin-bottom: 20px; }
        h2 { color: #94a3b8; margin: 20px 0 10px; }
        .container { max-width: 1400px; margin: 0 auto; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 20px; }
        .card { background: #1e293b; border-radius: 12px; padding: 20px; }
        .card h3 { color: #38bdf8; margin-bottom: 15px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { padding: 10px; text-align: left; border-bottom: 1px solid #334155; }
        th { background: #334155; color: #f1f5f9; }
        tr:hover { background: #334155; }
        .chart-container { height: 300px; margin-top: 20px; }
        .highlight { color: #22c55e; font-weight: bold; }
        .metric { display: inline-block; background: #334155; padding: 8px 16px; border-radius: 8px; margin: 5px; }
        .metric-value { font-size: 1.5em; font-weight: bold; color: #38bdf8; }
        .metric-label { font-size: 0.8em; color: #94a3b8; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🔬 Rapport d'Expérimentation Blockchain</h1>
        <p>Étude de l'impact de la taille et fréquence des blocs sur la performance</p>
        
        <div id="summary" class="card" style="margin: 20px 0;">
            <h3>📊 Résumé</h3>
            <div id="metrics-summary"></div>
        </div>
        
        <div class="grid">
            <div class="card">
                <h3>📈 TPS par Configuration</h3>
                <div class="chart-container">
                    <canvas id="tpsChart"></canvas>
                </div>
            </div>
            <div class="card">
                <h3>⏱️ Latence par Configuration</h3>
                <div class="chart-container">
                    <canvas id="latencyChart"></canvas>
                </div>
            </div>
        </div>
        
        <div class="card" style="margin-top: 20px;">
            <h3>📋 Tableau Comparatif</h3>
            <table id="resultsTable">
                <thead>
                    <tr>
                        <th>Configuration</th>
                        <th>BatchTimeout</th>
                        <th>MaxMessageCount</th>
                        <th>TPS</th>
                        <th>Latence Moy.</th>
                        <th>P95</th>
                        <th>P99</th>
                        <th>Succès %</th>
                    </tr>
                </thead>
                <tbody></tbody>
            </table>
        </div>
        
        <div class="grid" style="margin-top: 20px;">
            <div class="card">
                <h3>🎯 Impact du BatchTimeout</h3>
                <div class="chart-container">
                    <canvas id="batchTimeoutChart"></canvas>
                </div>
            </div>
            <div class="card">
                <h3>📦 Impact du MaxMessageCount</h3>
                <div class="chart-container">
                    <canvas id="maxMessageChart"></canvas>
                </div>
            </div>
        </div>
    </div>
    
    <script>
        // Les données seront injectées ici
        const experimentData = EXPERIMENT_DATA_PLACEHOLDER;
        
        // Générer le résumé
        const summaryDiv = document.getElementById('metrics-summary');
        if (experimentData.experiments.length > 0) {
            const bestTps = experimentData.experiments.reduce((a, b) => a.results.tps > b.results.tps ? a : b);
            const bestLatency = experimentData.experiments.reduce((a, b) => a.results.averageLatency < b.results.averageLatency ? a : b);
            
            summaryDiv.innerHTML = `
                <div class="metric"><span class="metric-value">${experimentData.experiments.length}</span><br><span class="metric-label">Tests exécutés</span></div>
                <div class="metric"><span class="metric-value">${bestTps.name}</span><br><span class="metric-label">Meilleur TPS (${bestTps.results.tps.toFixed(2)})</span></div>
                <div class="metric"><span class="metric-value">${bestLatency.name}</span><br><span class="metric-label">Meilleure Latence (${bestLatency.results.averageLatency.toFixed(0)}ms)</span></div>
            `;
        }
        
        // Tableau de résultats
        const tbody = document.querySelector('#resultsTable tbody');
        experimentData.experiments.forEach(exp => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${exp.name}</td>
                <td>${exp.config.batchTimeout}s</td>
                <td>${exp.config.maxMessageCount}</td>
                <td class="highlight">${exp.results.tps.toFixed(2)}</td>
                <td>${exp.results.averageLatency.toFixed(0)}ms</td>
                <td>${exp.results.p95Latency.toFixed(0)}ms</td>
                <td>${exp.results.p99Latency.toFixed(0)}ms</td>
                <td>${exp.results.successRate.toFixed(1)}%</td>
            `;
            tbody.appendChild(row);
        });
        
        // Graphique TPS
        new Chart(document.getElementById('tpsChart'), {
            type: 'bar',
            data: {
                labels: experimentData.experiments.map(e => e.name),
                datasets: [{
                    label: 'TPS',
                    data: experimentData.experiments.map(e => e.results.tps),
                    backgroundColor: '#22c55e',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, grid: { color: '#334155' } }, x: { grid: { display: false } } }
            }
        });
        
        // Graphique Latence
        new Chart(document.getElementById('latencyChart'), {
            type: 'bar',
            data: {
                labels: experimentData.experiments.map(e => e.name),
                datasets: [
                    { label: 'Moyenne', data: experimentData.experiments.map(e => e.results.averageLatency), backgroundColor: '#38bdf8', borderRadius: 4 },
                    { label: 'P95', data: experimentData.experiments.map(e => e.results.p95Latency), backgroundColor: '#f59e0b', borderRadius: 4 },
                    { label: 'P99', data: experimentData.experiments.map(e => e.results.p99Latency), backgroundColor: '#ef4444', borderRadius: 4 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { beginAtZero: true, grid: { color: '#334155' } }, x: { grid: { display: false } } }
            }
        });
        
        // Graphique impact BatchTimeout
        const batchTimeouts = [...new Set(experimentData.experiments.map(e => e.config.batchTimeout))];
        const batchData = batchTimeouts.map(bt => {
            const exps = experimentData.experiments.filter(e => e.config.batchTimeout === bt);
            return { timeout: bt, avgTps: exps.reduce((sum, e) => sum + e.results.tps, 0) / exps.length };
        });
        
        new Chart(document.getElementById('batchTimeoutChart'), {
            type: 'line',
            data: {
                labels: batchData.map(d => d.timeout + 's'),
                datasets: [{ label: 'TPS moyen', data: batchData.map(d => d.avgTps), borderColor: '#22c55e', tension: 0.3, fill: false }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });
        
        // Graphique impact MaxMessageCount
        const maxMessages = [...new Set(experimentData.experiments.map(e => e.config.maxMessageCount))].sort((a,b) => a-b);
        const msgData = maxMessages.map(mc => {
            const exps = experimentData.experiments.filter(e => e.config.maxMessageCount === mc);
            return { count: mc, avgTps: exps.reduce((sum, e) => sum + e.results.tps, 0) / exps.length };
        });
        
        new Chart(document.getElementById('maxMessageChart'), {
            type: 'line',
            data: {
                labels: msgData.map(d => d.count),
                datasets: [{ label: 'TPS moyen', data: msgData.map(d => d.avgTps), borderColor: '#38bdf8', tension: 0.3, fill: false }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
        });
    </script>
</body>
</html>
HTMLEOF

    # Injecter les données JSON
    local json_data=$(cat "$RESULTS_FILE")
    sed -i "s|EXPERIMENT_DATA_PLACEHOLDER|$json_data|g" "$report_file"
    
    echo -e "${GREEN}✅ Rapport HTML généré: $report_file${NC}"
}

# ============================================================================
# MAIN
# ============================================================================

echo -e "${YELLOW}🔍 Vérification des prérequis...${NC}"

# Vérifier que jq est installé
if ! command -v jq &> /dev/null; then
    echo -e "${RED}❌ jq n'est pas installé. Installation: sudo apt install jq${NC}"
    exit 1
fi

# Vérifier que le backend est disponible
if ! wait_for_backend; then
    echo -e "${RED}❌ Le backend n'est pas accessible. Démarrez-le d'abord.${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}✅ Prérequis OK${NC}"
echo ""
echo -e "${YELLOW}🚀 Début des expérimentations...${NC}"
echo ""

# Exécuter chaque configuration
for config in "${CONFIGS[@]}"; do
    run_experiment "$config"
    echo ""
    sleep 5  # Pause entre les tests
done

# Générer le rapport
generate_html_report

echo ""
echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}  ✅ EXPÉRIMENTATIONS TERMINÉES${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""
echo -e "${GREEN}📁 Résultats: $EXPERIMENT_DIR${NC}"
echo -e "${GREEN}📊 Rapport:   $EXPERIMENT_DIR/report.html${NC}"
echo -e "${GREEN}📋 JSON:      $RESULTS_FILE${NC}"
echo ""
echo -e "${YELLOW}Pour visualiser le rapport, ouvrez:${NC}"
echo -e "${YELLOW}  file://$EXPERIMENT_DIR/report.html${NC}"
