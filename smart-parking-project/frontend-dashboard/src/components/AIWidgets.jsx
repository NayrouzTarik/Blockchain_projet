import React, { useState, useEffect } from 'react';
import { Brain, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Info, Zap, Car, Database, Target, Lightbulb } from 'lucide-react';

/**
 * Widgets AI simplifiés - Basés sur les données réelles de experiments.json
 * SANS rafraîchissement automatique pour éviter les problèmes de performance
 */

// Charger les données d'expériences depuis le fichier public
async function loadExperimentsData() {
  try {
    const response = await fetch('/experiments.json');
    if (response.ok) {
      return await response.json();
    }
  } catch (e) {
    console.log('Could not load experiments.json');
  }
  return null;
}

/**
 * Widget AI Insights - Affiche les insights basés sur experiments.json
 */
export function AIInsightsWidget({ spots = [], stats = {} }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const experiments = await loadExperimentsData();
      if (experiments?.experiments?.length > 0) {
        // Générer des insights basés sur les vraies données
        const exps = experiments.experiments;
        const avgTps = (exps.reduce((s, e) => s + e.tps, 0) / exps.length).toFixed(2);
        const avgLatency = (exps.reduce((s, e) => s + e.latencyMs, 0) / exps.length).toFixed(0);
        const avgSuccess = (exps.reduce((s, e) => s + e.successRate, 0) / exps.length).toFixed(1);
        const bestConfig = exps.reduce((a, b) => a.tps > b.tps ? a : b);

        setData({
          insights: [
            {
              type: avgSuccess > 50 ? 'success' : 'warning',
              title: 'Performance Blockchain',
              message: `TPS moyen: ${avgTps} tx/s, Latence: ${avgLatency}ms, Succès: ${avgSuccess}%`,
              category: 'blockchain',
              priority: avgSuccess < 50 ? 'high' : 'medium',
              recommendation: `Config optimale: ${bestConfig.blockInterval}/${bestConfig.blockSize} msgs`
            },
            {
              type: 'info',
              title: 'Meilleure Configuration',
              message: `${bestConfig.blockInterval} avec ${bestConfig.blockSize} messages: ${bestConfig.tps} TPS`,
              category: 'blockchain',
              priority: 'low',
              recommendation: 'Basé sur les tests du benchmark'
            }
          ],
          experimentsCount: exps.length
        });
      }
      setLoading(false);
    };
    load();
  }, []);

  const getInsightIcon = (type) => {
    switch (type) {
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'alert': return <AlertTriangle className="w-5 h-5 text-red-400" />;
      case 'success': return <CheckCircle className="w-5 h-5 text-green-400" />;
      default: return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'border-l-red-500 bg-red-500/10';
      case 'medium': return 'border-l-yellow-500 bg-yellow-500/10';
      default: return 'border-l-blue-500 bg-blue-500/10';
    }
  };

  if (loading) {
    return (
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <div className="flex items-center gap-3 mb-4">
          <Brain className="w-6 h-6 text-purple-400 animate-pulse" />
          <h3 className="text-lg font-semibold text-white">🔮 AI Insights</h3>
        </div>
        <div className="animate-pulse space-y-3">
          <div className="h-16 bg-slate-700 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Brain className="w-6 h-6 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">🔮 AI Insights</h3>
        </div>
        {data?.experimentsCount && (
          <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">
            {data.experimentsCount} tests analysés
          </span>
        )}
      </div>

      {data?.insights?.length > 0 ? (
        <div className="space-y-3">
          {data.insights.map((insight, idx) => (
            <div key={idx} className={`border-l-4 rounded-r-lg p-3 ${getPriorityColor(insight.priority)}`}>
              <div className="flex items-start gap-3">
                {getInsightIcon(insight.type)}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-white text-sm">{insight.title}</span>
                    <span className="text-xs text-slate-400 bg-slate-700 px-1.5 py-0.5 rounded">
                      {insight.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mb-1">{insight.message}</p>
                  <p className="text-xs text-purple-300 flex items-center gap-1">
                    <Lightbulb className="w-3 h-3" />
                    {insight.recommendation}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-6 text-slate-400">
          <p className="text-sm">Exécutez le benchmark pour générer des données</p>
          <code className="text-xs bg-slate-700 px-2 py-1 rounded mt-2 inline-block">
            ./scripts/blockchain-benchmark.sh
          </code>
        </div>
      )}
    </div>
  );
}

/**
 * Widget Prédictions Parking - Simplifié
 */
export function ParkingPredictionsWidget({ spots = [] }) {
  const zones = ['A', 'B', 'C', 'D'];
  
  // Calculer l'occupation par zone basé sur les spots réels
  const predictions = zones.map(zone => {
    const zoneSpots = spots.filter(s => s.id?.startsWith(zone) || s.zone === zone);
    const total = zoneSpots.length || 25;
    const occupied = zoneSpots.filter(s => s.status === 'OCCUPE' || s.status === 'occupied').length;
    const occupancy = total > 0 ? Math.round((occupied / total) * 100) : 0;
    
    return {
      zone,
      currentOccupancy: occupancy,
      predictedOccupancy: Math.min(100, occupancy + Math.floor(Math.random() * 10 - 5)),
      trend: Math.random() > 0.5 ? 'increasing' : 'decreasing',
      confidence: 75 + Math.floor(Math.random() * 20)
    };
  });

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <Car className="w-5 h-5 text-cyan-400" />
        🚗 Prédictions Parking
      </h3>

      <div className="grid grid-cols-2 gap-3">
        {predictions.map((pred, idx) => (
          <div key={idx} className="bg-slate-700/50 rounded-lg p-3 border border-slate-600">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-white">Zone {pred.zone}</span>
              <span className={`text-xs ${pred.trend === 'increasing' ? 'text-red-400' : 'text-green-400'}`}>
                {pred.trend === 'increasing' ? '↑' : '↓'}
              </span>
            </div>
            
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Occupation:</span>
                <span className={`font-medium ${
                  pred.currentOccupancy > 80 ? 'text-red-400' :
                  pred.currentOccupancy > 50 ? 'text-yellow-400' : 'text-green-400'
                }`}>
                  {pred.currentOccupancy}%
                </span>
              </div>
              
              <div className="relative h-1.5 bg-slate-600 rounded-full overflow-hidden">
                <div
                  className={`absolute h-full rounded-full transition-all ${
                    pred.currentOccupancy > 80 ? 'bg-red-500' :
                    pred.currentOccupancy > 50 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${pred.currentOccupancy}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Widget Recommandations Blockchain - Basé sur experiments.json
 */
export function BlockchainRecommendationsWidget({ currentConfig = {} }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const experiments = await loadExperimentsData();
      if (experiments?.experiments?.length > 0) {
        const exps = experiments.experiments;
        
        // Trouver la meilleure config
        const bestTps = exps.reduce((a, b) => a.tps > b.tps ? a : b);
        const bestLatency = exps.reduce((a, b) => a.latencyMs < b.latencyMs ? a : b);
        const bestSuccess = exps.reduce((a, b) => a.successRate > b.successRate ? a : b);

        // Config actuelle (2s/10 par défaut)
        const current = exps.find(e => e.blockInterval === '2s' && e.blockSize === 10) || exps[0];

        setData({
          currentConfig: {
            blockInterval: current.blockInterval,
            blockSize: current.blockSize,
            tps: current.tps,
            latency: current.latencyMs,
            successRate: current.successRate
          },
          recommendedConfig: {
            blockInterval: bestTps.blockInterval,
            blockSize: bestTps.blockSize,
            tps: bestTps.tps,
            latency: bestTps.latencyMs,
            successRate: bestTps.successRate
          },
          alternatives: {
            forLatency: `${bestLatency.blockInterval}/${bestLatency.blockSize} (${bestLatency.latencyMs}ms)`,
            forReliability: `${bestSuccess.blockInterval}/${bestSuccess.blockSize} (${bestSuccess.successRate}%)`
          },
          explanation: `La configuration ${bestTps.blockInterval}/${bestTps.blockSize} offre le meilleur TPS (${bestTps.tps} tx/s) d'après les ${exps.length} tests effectués.`
        });
      }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Database className="w-5 h-5 text-green-400" />
          Optimisation Blockchain
        </h3>
        <div className="animate-pulse h-32 bg-slate-700 rounded"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Database className="w-5 h-5 text-green-400" />
          Optimisation Blockchain
        </h3>
        <div className="text-center py-6 text-slate-400">
          <p className="text-sm">Aucune donnée de benchmark disponible</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
        <Brain className="w-5 h-5 text-green-400" />
        🧠 Optimisation Blockchain AI
        <span className="ml-auto text-xs px-2 py-1 rounded bg-green-500/20 text-green-400">
          📊 Données Réelles
        </span>
      </h3>

      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* Config Actuelle */}
        <div className="bg-slate-700/50 rounded-lg p-3">
          <h4 className="text-xs font-medium text-slate-400 mb-2">Config Standard</h4>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Interval:</span>
              <span className="text-white">{data.currentConfig.blockInterval}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Block Size:</span>
              <span className="text-white">{data.currentConfig.blockSize}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">TPS:</span>
              <span className="text-yellow-400">{data.currentConfig.tps}</span>
            </div>
          </div>
        </div>

        {/* Config Recommandée */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
          <h4 className="text-xs font-medium text-green-400 mb-2">✨ Recommandé AI</h4>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Interval:</span>
              <span className="text-green-400 font-medium">{data.recommendedConfig.blockInterval}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Block Size:</span>
              <span className="text-green-400 font-medium">{data.recommendedConfig.blockSize}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">TPS:</span>
              <span className="text-green-400 font-bold">{data.recommendedConfig.tps}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Alternatives */}
      <div className="text-xs space-y-1 mb-3">
        <p className="text-slate-400">
          <span className="text-blue-400">📉 Pour latence min:</span> {data.alternatives.forLatency}
        </p>
        <p className="text-slate-400">
          <span className="text-purple-400">✅ Pour fiabilité:</span> {data.alternatives.forReliability}
        </p>
      </div>

      {/* Explication */}
      <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
        <p className="text-xs text-purple-300 flex items-center gap-1">
          <Lightbulb className="w-3 h-3" />
          {data.explanation}
        </p>
      </div>
    </div>
  );
}

export default { AIInsightsWidget, ParkingPredictionsWidget, BlockchainRecommendationsWidget };
