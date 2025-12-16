import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ScatterChart, Scatter, ComposedChart
} from 'recharts';
import {
  Activity, TrendingUp, TrendingDown, Zap, Clock, CheckCircle, AlertTriangle,
  RefreshCw, Database, Brain, Target, Settings, Info, BarChart2, GitBranch
} from 'lucide-react';
import aiService from '../services/aiService';

/**
 * Page d'Analyse Performance Blockchain
 * Basée sur les données RÉELLES du fichier experiments.json
 */
export default function BlockchainAnalysis() {
  const [experiments, setExperiments] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPriority, setSelectedPriority] = useState('balanced');
  const [optimalConfig, setOptimalConfig] = useState(null);
  const [aiConnected, setAiConnected] = useState(false);

  // Charger les données au montage
  useEffect(() => {
    loadData();
  }, []);

  // Charger la config optimale quand la priorité change
  useEffect(() => {
    if (aiConnected) {
      loadOptimalConfig();
    }
  }, [selectedPriority, aiConnected]);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const isHealthy = await aiService.checkHealth();
      setAiConnected(isHealthy);

      if (isHealthy) {
        // Charger les données depuis l'AI Agent
        const [experimentsRes, analysisRes] = await Promise.all([
          aiService.getExperiments(),
          aiService.getExperimentsAnalysis()
        ]);

        if (experimentsRes?.data?.experiments) {
          setExperiments(experimentsRes.data.experiments);
        }
        if (analysisRes?.data) {
          setAnalysis(analysisRes.data);
        }
      } else {
        // Fallback: charger directement depuis le fichier public
        const response = await fetch('/experiments.json');
        const data = await response.json();
        setExperiments(data.experiments || []);
        // Générer une analyse locale basique
        setAnalysis(generateLocalAnalysis(data.experiments));
      }
    } catch (err) {
      console.error('Error loading data:', err);
      setError('Erreur lors du chargement des données');
      // Essayer le fallback
      try {
        const response = await fetch('/experiments.json');
        const data = await response.json();
        setExperiments(data.experiments || []);
        setAnalysis(generateLocalAnalysis(data.experiments));
      } catch {
        setError('Impossible de charger les données des expériences');
      }
    }

    setLoading(false);
  };

  const loadOptimalConfig = async () => {
    try {
      const res = await aiService.getOptimalConfiguration(selectedPriority);
      if (res?.data) {
        setOptimalConfig(res.data);
      }
    } catch (err) {
      console.error('Error loading optimal config:', err);
    }
  };

  // Analyse locale si AI Agent non disponible
  const generateLocalAnalysis = (exps) => {
    if (!exps || exps.length === 0) return null;

    const tpsValues = exps.map(e => e.tps);
    const latencyValues = exps.map(e => e.latencyMs);
    const successRates = exps.map(e => e.successRate);

    // Trouver les configs optimales
    const maxTps = exps.reduce((best, e) => e.tps > best.tps ? e : best);
    const minLatency = exps.reduce((best, e) => e.latencyMs < best.latencyMs ? e : best);

    return {
      statistics: {
        tps: {
          min: Math.min(...tpsValues),
          max: Math.max(...tpsValues),
          avg: (tpsValues.reduce((a, b) => a + b, 0) / tpsValues.length).toFixed(2)
        },
        latency: {
          min: Math.min(...latencyValues),
          max: Math.max(...latencyValues),
          avg: (latencyValues.reduce((a, b) => a + b, 0) / latencyValues.length).toFixed(0)
        },
        successRate: {
          min: Math.min(...successRates).toFixed(2),
          max: Math.max(...successRates).toFixed(2),
          avg: (successRates.reduce((a, b) => a + b, 0) / successRates.length).toFixed(2)
        }
      },
      optimalConfigs: {
        balanced: { optimal: maxTps, reason: 'Meilleur débit global' },
        throughput: { optimal: maxTps, reason: `TPS maximum: ${maxTps.tps}` },
        latency: { optimal: minLatency, reason: `Latence minimale: ${minLatency.latencyMs}ms` }
      },
      blockSizeImpact: generateBlockSizeImpact(exps),
      blockFrequencyImpact: generateFrequencyImpact(exps)
    };
  };

  // Générer l'analyse de l'impact de la taille des blocs
  const generateBlockSizeImpact = (exps) => {
    const byInterval = {};
    exps.forEach(exp => {
      if (!byInterval[exp.blockInterval]) byInterval[exp.blockInterval] = [];
      byInterval[exp.blockInterval].push(exp);
    });

    const analysis = [];
    for (const [interval, items] of Object.entries(byInterval)) {
      const sorted = items.sort((a, b) => a.blockSize - b.blockSize);
      if (sorted.length >= 2) {
        const smallest = sorted[0];
        const largest = sorted[sorted.length - 1];
        const tpsImprovement = ((largest.tps - smallest.tps) / smallest.tps * 100).toFixed(1);
        analysis.push({
          blockInterval: interval,
          smallestBlockSize: smallest.blockSize,
          largestBlockSize: largest.blockSize,
          tpsImprovement: parseFloat(tpsImprovement),
          recommendation: parseFloat(tpsImprovement) > 20 
            ? 'Augmenter la taille des blocs est bénéfique'
            : 'Impact limité'
        });
      }
    }
    
    const avgImprovement = analysis.length > 0 
      ? analysis.reduce((sum, a) => sum + a.tpsImprovement, 0) / analysis.length 
      : 0;

    return {
      analysis,
      conclusion: avgImprovement > 30 
        ? '✅ Augmenter la taille des blocs améliore significativement le débit.'
        : '⚠️ L\'impact de la taille des blocs est modéré.'
    };
  };

  // Générer l'analyse de l'impact de la fréquence
  const generateFrequencyImpact = (exps) => {
    const bySize = {};
    exps.forEach(exp => {
      if (!bySize[exp.blockSize]) bySize[exp.blockSize] = [];
      bySize[exp.blockSize].push(exp);
    });

    const analysis = [];
    for (const [size, items] of Object.entries(bySize)) {
      const sorted = items.sort((a, b) => a.blockIntervalMs - b.blockIntervalMs);
      if (sorted.length >= 2) {
        const fastest = sorted[0];
        const slowest = sorted[sorted.length - 1];
        const latencyImprovement = ((slowest.latencyMs - fastest.latencyMs) / slowest.latencyMs * 100).toFixed(1);
        analysis.push({
          blockSize: parseInt(size),
          fastestInterval: fastest.blockInterval,
          slowestInterval: slowest.blockInterval,
          latencyImprovement: parseFloat(latencyImprovement),
          recommendation: parseFloat(latencyImprovement) > 50 
            ? 'Fréquence élevée recommandée pour basse latence'
            : 'Impact modéré'
        });
      }
    }

    const avgImprovement = analysis.length > 0 
      ? analysis.reduce((sum, a) => sum + a.latencyImprovement, 0) / analysis.length 
      : 0;

    return {
      analysis,
      conclusion: avgImprovement > 50 
        ? '✅ Une fréquence élevée réduit drastiquement la latence.'
        : '⚠️ L\'impact de la fréquence est modéré.'
    };
  };

  // Préparer les données pour les graphiques
  const prepareChartData = () => {
    return experiments.map(exp => ({
      ...exp,
      config: `${exp.blockInterval}/${exp.blockSize}`,
      label: `${exp.blockInterval} - ${exp.blockSize} msgs`
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">Chargement des analyses...</p>
        </div>
      </div>
    );
  }

  const chartData = prepareChartData();
  const stats = analysis?.statistics;

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart2 className="w-8 h-8 text-blue-500" />
            Analyse Performance Blockchain
          </h1>
          <p className="text-slate-400 mt-1">
            Impact de la taille et fréquence des blocs - Données réelles de experiments.json
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
            aiConnected ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
          }`}>
            <Brain className="w-4 h-4" />
            {aiConnected ? 'AI Agent Connecté' : 'Analyse Locale'}
          </div>
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
          >
            <RefreshCw className="w-4 h-4" />
            Actualiser
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-400 p-4 rounded-lg mb-6">
          {error}
        </div>
      )}

      {experiments.length === 0 ? (
        <div className="bg-yellow-500/20 border border-yellow-500 text-yellow-400 p-6 rounded-lg text-center">
          <AlertTriangle className="w-12 h-12 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Aucune donnée d'expérience</h3>
          <p>Exécutez le benchmark pour générer des données:</p>
          <code className="block mt-2 bg-slate-800 p-2 rounded">./scripts/blockchain-benchmark.sh</code>
        </div>
      ) : (
        <>
          {/* Stats Overview */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <StatCard icon={Zap} title="TPS Max" value={stats.tps?.max} unit="tx/s" color="green" />
              <StatCard icon={Clock} title="Latence Min" value={stats.latency?.min} unit="ms" color="blue" />
              <StatCard icon={Activity} title="TPS Moyen" value={stats.tps?.avg} unit="tx/s" color="purple" />
              <StatCard icon={Database} title="Expériences" value={experiments.length} unit="tests" color="yellow" />
            </div>
          )}

          {/* Configuration Optimale */}
          {analysis?.optimalConfigs && (
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-green-400" />
                  Configuration Optimale Recommandée (AI)
                </h2>
                <div className="flex gap-2">
                  {['balanced', 'throughput', 'latency'].map(priority => (
                    <button
                      key={priority}
                      onClick={() => setSelectedPriority(priority)}
                      className={`px-3 py-1 rounded text-sm transition ${
                        selectedPriority === priority
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                      }`}
                    >
                      {priority === 'balanced' ? 'Équilibré' :
                       priority === 'throughput' ? 'Débit Max' : 'Latence Min'}
                    </button>
                  ))}
                </div>
              </div>

              {(optimalConfig?.optimal || analysis.optimalConfigs[selectedPriority]?.optimal) && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {(() => {
                    const opt = optimalConfig?.optimal || analysis.optimalConfigs[selectedPriority]?.optimal;
                    return (
                      <>
                        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-center">
                          <p className="text-sm text-slate-400">Block Interval</p>
                          <p className="text-2xl font-bold text-green-400">{opt.blockInterval}</p>
                        </div>
                        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-center">
                          <p className="text-sm text-slate-400">Block Size</p>
                          <p className="text-2xl font-bold text-green-400">{opt.blockSize} msgs</p>
                        </div>
                        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 text-center">
                          <p className="text-sm text-slate-400">TPS</p>
                          <p className="text-2xl font-bold text-blue-400">{opt.tps}</p>
                        </div>
                        <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4 text-center">
                          <p className="text-sm text-slate-400">Latence</p>
                          <p className="text-2xl font-bold text-purple-400">{opt.latencyMs}ms</p>
                        </div>
                        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 text-center">
                          <p className="text-sm text-slate-400">Succès</p>
                          <p className="text-2xl font-bold text-yellow-400">{opt.successRate}%</p>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

              {(optimalConfig?.reason || analysis.optimalConfigs[selectedPriority]?.reason) && (
                <div className="mt-4 bg-slate-700/50 rounded-lg p-3">
                  <p className="text-sm text-slate-300 flex items-center gap-2">
                    <Info className="w-4 h-4 text-blue-400" />
                    {optimalConfig?.reason || analysis.optimalConfigs[selectedPriority]?.reason}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Graphiques */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* TPS par Configuration */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-400" />
                TPS par Configuration
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="config" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
                  <YAxis tick={{ fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                  <Bar dataKey="tps" fill="#22c55e" name="TPS" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Latence par Configuration */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" />
                Latence par Configuration
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="config" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
                  <YAxis tick={{ fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                  <Bar dataKey="latencyMs" fill="#3b82f6" name="Latence (ms)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="p95Latency" fill="#8b5cf6" name="P95 (ms)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* TPS vs Latence (Scatter) */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-purple-400" />
                Corrélation TPS / Latence
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" dataKey="tps" name="TPS" tick={{ fill: '#94a3b8' }} label={{ value: 'TPS', position: 'bottom', fill: '#94a3b8' }} />
                  <YAxis type="number" dataKey="latencyMs" name="Latence" tick={{ fill: '#94a3b8' }} label={{ value: 'Latence (ms)', angle: -90, position: 'left', fill: '#94a3b8' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }}
                    formatter={(value, name) => [value, name === 'tps' ? 'TPS' : 'Latence (ms)']}
                    labelFormatter={(label) => `Config: ${chartData.find(d => d.tps === label)?.config || ''}`}
                  />
                  <Scatter name="Configurations" data={chartData} fill="#a855f7" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            {/* Comparaison TPS et Latence */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-yellow-400" />
                TPS vs Latence par Configuration
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="config" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-45} textAnchor="end" height={80} />
                  <YAxis yAxisId="left" tick={{ fill: '#94a3b8' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                  <Legend />
                  <Bar yAxisId="left" dataKey="tps" fill="#22c55e" name="TPS" />
                  <Line yAxisId="right" type="monotone" dataKey="latencyMs" stroke="#f59e0b" name="Latence (ms)" strokeWidth={2} dot={{ fill: '#f59e0b' }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Analyse détaillée */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Impact Taille Blocs */}
            {analysis?.blockSizeImpact?.analysis && (
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h3 className="text-lg font-semibold text-white mb-4">
                  📊 Impact de la Taille des Blocs
                </h3>
                <div className="space-y-4">
                  {analysis.blockSizeImpact.analysis.map((item, idx) => (
                    <div key={idx} className="bg-slate-700/50 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-300">Interval: {item.blockInterval}</span>
                        <span className={`text-sm px-2 py-1 rounded ${
                          item.tpsImprovement > 30 ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'
                        }`}>
                          +{item.tpsImprovement}% TPS
                        </span>
                      </div>
                      <p className="text-sm text-slate-400">
                        De {item.smallestBlockSize} à {item.largestBlockSize} messages/bloc
                      </p>
                      <p className="text-xs text-slate-500 mt-2">{item.recommendation}</p>
                    </div>
                  ))}
                </div>
                {analysis.blockSizeImpact.conclusion && (
                  <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                    <p className="text-sm text-purple-300">{analysis.blockSizeImpact.conclusion}</p>
                  </div>
                )}
              </div>
            )}

            {/* Impact Fréquence Blocs */}
            {analysis?.blockFrequencyImpact?.analysis && (
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h3 className="text-lg font-semibold text-white mb-4">
                  ⏱️ Impact de la Fréquence des Blocs
                </h3>
                <div className="space-y-4">
                  {analysis.blockFrequencyImpact.analysis.map((item, idx) => (
                    <div key={idx} className="bg-slate-700/50 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-300">Block Size: {item.blockSize}</span>
                        <span className={`text-sm px-2 py-1 rounded ${
                          item.latencyImprovement > 50 ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'
                        }`}>
                          -{item.latencyImprovement}% Latence
                        </span>
                      </div>
                      <p className="text-sm text-slate-400">
                        De {item.slowestInterval} à {item.fastestInterval}
                      </p>
                      <p className="text-xs text-slate-500 mt-2">{item.recommendation}</p>
                    </div>
                  ))}
                </div>
                {analysis.blockFrequencyImpact.conclusion && (
                  <div className="mt-4 p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                    <p className="text-sm text-cyan-300">{analysis.blockFrequencyImpact.conclusion}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tableau des résultats */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-slate-400" />
              Données Brutes des Expériences (experiments.json)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-400">Config</th>
                    <th className="text-right py-3 px-4 text-slate-400">TPS</th>
                    <th className="text-right py-3 px-4 text-slate-400">Latence</th>
                    <th className="text-right py-3 px-4 text-slate-400">P95</th>
                    <th className="text-right py-3 px-4 text-slate-400">P99</th>
                    <th className="text-right py-3 px-4 text-slate-400">Total TX</th>
                    <th className="text-right py-3 px-4 text-slate-400">Succès</th>
                  </tr>
                </thead>
                <tbody>
                  {experiments.map((exp, idx) => (
                    <tr key={idx} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                      <td className="py-3 px-4 text-white font-medium">
                        {exp.blockInterval} / {exp.blockSize}
                      </td>
                      <td className="py-3 px-4 text-right text-green-400">{exp.tps}</td>
                      <td className="py-3 px-4 text-right text-blue-400">{exp.latencyMs}ms</td>
                      <td className="py-3 px-4 text-right text-purple-400">{exp.p95Latency}ms</td>
                      <td className="py-3 px-4 text-right text-purple-400">{exp.p99Latency}ms</td>
                      <td className="py-3 px-4 text-right text-slate-300">{exp.totalTransactions}</td>
                      <td className={`py-3 px-4 text-right ${
                        exp.successRate > 98 ? 'text-green-400' : 
                        exp.successRate > 95 ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {exp.successRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// Composant StatCard
function StatCard({ icon: Icon, title, value, unit, color }) {
  const colorClasses = {
    green: 'text-green-400 bg-green-500/20',
    blue: 'text-blue-400 bg-blue-500/20',
    purple: 'text-purple-400 bg-purple-500/20',
    yellow: 'text-yellow-400 bg-yellow-500/20',
    red: 'text-red-400 bg-red-500/20'
  };

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className={`text-2xl font-bold ${colorClasses[color].split(' ')[0]}`}>
            {value} <span className="text-sm font-normal text-slate-500">{unit}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
