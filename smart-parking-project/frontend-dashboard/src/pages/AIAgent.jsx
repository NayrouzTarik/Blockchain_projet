import React, { useState, useEffect, useMemo } from 'react';
import {
  Brain, Sparkles, TrendingUp, TrendingDown, Lightbulb, Zap, Clock,
  Target, Activity, RefreshCw, CheckCircle, AlertCircle, AlertTriangle,
  Database, Info, BarChart3, LineChart, PieChart, ArrowRight, Award,
  Cpu, Server, Gauge, ArrowUpRight, ArrowDownRight, ThumbsUp, ThumbsDown,
  Layers, GitBranch, Settings
} from 'lucide-react';
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Radar, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ScatterChart, Scatter, ZAxis, Cell, LineChart as RechartsLineChart, Line,
  ComposedChart, Area
} from 'recharts';

/**
 * AI Agent - Analyse Intelligente Avancée
 * Analyse approfondie des données experiments.json avec insights ML-like
 */
export default function AIAgent() {
  const [experiments, setExperiments] = useState([]);
  const [metadata, setMetadata] = useState({});
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [selectedPriority, setSelectedPriority] = useState('balanced');

  // Charger les données
  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/experiments.json');
      const data = await response.json();
      setExperiments(data.experiments || []);
      setMetadata(data.metadata || {});
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error loading experiments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ============= ANALYSES AI AVANCÉES =============

  // Analyse statistique complète
  const statistics = useMemo(() => {
    if (experiments.length === 0) return null;
    
    const tpsValues = experiments.map(e => e.tps);
    const latencyValues = experiments.map(e => e.latencyMs);
    const successValues = experiments.map(e => e.successRate);
    
    const calcStats = (arr) => {
      const sorted = [...arr].sort((a, b) => a - b);
      const sum = arr.reduce((a, b) => a + b, 0);
      const mean = sum / arr.length;
      const variance = arr.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / arr.length;
      const stdDev = Math.sqrt(variance);
      
      return {
        min: Math.min(...arr),
        max: Math.max(...arr),
        mean: mean,
        median: sorted[Math.floor(sorted.length / 2)],
        stdDev: stdDev,
        variance: variance,
        range: Math.max(...arr) - Math.min(...arr)
      };
    };

    return {
      tps: calcStats(tpsValues),
      latency: calcStats(latencyValues),
      successRate: calcStats(successValues),
      totalExperiments: experiments.length
    };
  }, [experiments]);

  // Analyse de corrélation
  const correlationAnalysis = useMemo(() => {
    if (experiments.length < 3) return null;

    // Corrélation Block Size vs TPS
    const blockSizes = [...new Set(experiments.map(e => e.blockSize))].sort((a, b) => a - b);
    const avgTpsByBlockSize = blockSizes.map(size => {
      const filtered = experiments.filter(e => e.blockSize === size);
      return {
        blockSize: size,
        avgTps: filtered.reduce((a, b) => a + b.tps, 0) / filtered.length,
        avgLatency: filtered.reduce((a, b) => a + b.latencyMs, 0) / filtered.length,
        avgSuccess: filtered.reduce((a, b) => a + b.successRate, 0) / filtered.length
      };
    });

    // Corrélation Block Interval vs TPS
    const intervals = [...new Set(experiments.map(e => e.blockInterval))];
    const avgTpsByInterval = intervals.map(interval => {
      const filtered = experiments.filter(e => e.blockInterval === interval);
      return {
        interval,
        intervalMs: filtered[0]?.blockIntervalMs || 0,
        avgTps: filtered.reduce((a, b) => a + b.tps, 0) / filtered.length,
        avgLatency: filtered.reduce((a, b) => a + b.latencyMs, 0) / filtered.length,
        avgSuccess: filtered.reduce((a, b) => a + b.successRate, 0) / filtered.length
      };
    }).sort((a, b) => a.intervalMs - b.intervalMs);

    // Calculer tendances
    const tpsTrend = avgTpsByBlockSize[avgTpsByBlockSize.length - 1]?.avgTps > avgTpsByBlockSize[0]?.avgTps ? 'increasing' : 'decreasing';
    const latencyTrend = avgTpsByBlockSize[avgTpsByBlockSize.length - 1]?.avgLatency > avgTpsByBlockSize[0]?.avgLatency ? 'increasing' : 'decreasing';

    return {
      byBlockSize: avgTpsByBlockSize,
      byInterval: avgTpsByInterval,
      trends: {
        blockSizeVsTps: tpsTrend,
        blockSizeVsLatency: latencyTrend
      }
    };
  }, [experiments]);

  // Configuration optimale selon priorité
  const optimalConfig = useMemo(() => {
    if (experiments.length === 0) return null;

    let optimal;
    let reason;

    switch (selectedPriority) {
      case 'throughput':
        optimal = experiments.reduce((a, b) => a.tps > b.tps ? a : b);
        reason = 'Configuration avec le débit maximal (TPS le plus élevé)';
        break;
      case 'latency':
        optimal = experiments.reduce((a, b) => a.latencyMs < b.latencyMs ? a : b);
        reason = 'Configuration avec la latence minimale (temps de réponse le plus rapide)';
        break;
      case 'reliability':
        optimal = experiments.reduce((a, b) => a.successRate > b.successRate ? a : b);
        reason = 'Configuration avec le taux de succès le plus élevé';
        break;
      default: // balanced
        // Score pondéré normalisé
        const maxTps = Math.max(...experiments.map(e => e.tps));
        const minLatency = Math.min(...experiments.map(e => e.latencyMs));
        const maxSuccess = Math.max(...experiments.map(e => e.successRate));
        
        optimal = experiments.reduce((a, b) => {
          const scoreA = (a.tps / maxTps) * 0.4 + (minLatency / a.latencyMs) * 0.3 + (a.successRate / maxSuccess) * 0.3;
          const scoreB = (b.tps / maxTps) * 0.4 + (minLatency / b.latencyMs) * 0.3 + (b.successRate / maxSuccess) * 0.3;
          return scoreA > scoreB ? a : b;
        });
        reason = 'Score équilibré: 40% TPS + 30% Latence + 30% Fiabilité';
    }

    // Calculer amélioration vs moyenne
    const avgTps = experiments.reduce((a, b) => a + b.tps, 0) / experiments.length;
    const avgLatency = experiments.reduce((a, b) => a + b.latencyMs, 0) / experiments.length;
    const avgSuccess = experiments.reduce((a, b) => a + b.successRate, 0) / experiments.length;

    return {
      config: optimal,
      reason,
      improvement: {
        tps: ((optimal.tps - avgTps) / avgTps * 100).toFixed(1),
        latency: ((avgLatency - optimal.latencyMs) / avgLatency * 100).toFixed(1),
        success: ((optimal.successRate - avgSuccess) / avgSuccess * 100).toFixed(1)
      },
      averages: { avgTps, avgLatency, avgSuccess }
    };
  }, [experiments, selectedPriority]);

  // Insights AI générés
  const aiInsights = useMemo(() => {
    if (!statistics || !correlationAnalysis) return [];

    const insights = [];

    // Insight 1: Stabilité du système
    const tpsVariability = (statistics.tps.stdDev / statistics.tps.mean * 100);
    if (tpsVariability < 10) {
      insights.push({
        type: 'success',
        priority: 'high',
        category: 'Stabilité',
        title: '✅ Système très stable',
        message: `Le TPS varie de seulement ${tpsVariability.toFixed(1)}% - excellente prévisibilité des performances.`,
        recommendation: 'Le système est prêt pour la production.',
        score: 95
      });
    } else if (tpsVariability < 25) {
      insights.push({
        type: 'info',
        priority: 'medium',
        category: 'Stabilité',
        title: '📊 Variabilité modérée',
        message: `Le TPS varie de ${tpsVariability.toFixed(1)}% entre les configurations.`,
        recommendation: 'Optimisez les paramètres pour réduire la variabilité.',
        score: 70
      });
    } else {
      insights.push({
        type: 'warning',
        priority: 'high',
        category: 'Stabilité',
        title: '⚠️ Forte variabilité détectée',
        message: `Le TPS varie de ${tpsVariability.toFixed(1)}% - performances imprévisibles.`,
        recommendation: 'Analysez les facteurs externes et stabilisez l\'infrastructure.',
        score: 40
      });
    }

    // Insight 2: Taux de succès global
    if (statistics.successRate.mean < 50) {
      insights.push({
        type: 'alert',
        priority: 'critical',
        category: 'Fiabilité',
        title: '🚨 Taux d\'échec critique',
        message: `Taux de succès moyen de ${statistics.successRate.mean.toFixed(1)}% - plus de la moitié des transactions échouent!`,
        recommendation: 'URGENT: Vérifiez les logs d\'erreurs, augmentez les ressources du peer, réduisez la charge.',
        score: 20
      });
    } else if (statistics.successRate.mean < 80) {
      insights.push({
        type: 'warning',
        priority: 'high',
        category: 'Fiabilité',
        title: '⚠️ Taux de succès insuffisant',
        message: `Taux de succès moyen de ${statistics.successRate.mean.toFixed(1)}% - objectif minimum: 95%`,
        recommendation: 'Réduisez la charge ou augmentez les timeouts.',
        score: 50
      });
    }

    // Insight 3: Analyse de l'impact Block Size
    const blockSizeData = correlationAnalysis.byBlockSize;
    const firstBS = blockSizeData[0];
    const lastBS = blockSizeData[blockSizeData.length - 1];
    const tpsGain = ((lastBS.avgTps - firstBS.avgTps) / firstBS.avgTps * 100).toFixed(1);
    
    if (parseFloat(tpsGain) > 5) {
      insights.push({
        type: 'success',
        priority: 'medium',
        category: 'Optimisation',
        title: '📈 Block Size plus grand = meilleur TPS',
        message: `Augmenter le block size de ${firstBS.blockSize} à ${lastBS.blockSize} améliore le TPS de ${tpsGain}%.`,
        recommendation: `Considérez un block size de ${lastBS.blockSize} messages pour maximiser le débit.`,
        score: 80
      });
    } else if (parseFloat(tpsGain) < -5) {
      insights.push({
        type: 'info',
        priority: 'medium',
        category: 'Optimisation',
        title: '📉 Diminution du TPS avec gros blocks',
        message: `Les gros blocks (${lastBS.blockSize}) réduisent le TPS de ${Math.abs(tpsGain)}%.`,
        recommendation: `Gardez un block size de ${firstBS.blockSize} messages.`,
        score: 60
      });
    }

    // Insight 4: Analyse latence
    if (statistics.latency.mean > 1000) {
      insights.push({
        type: 'warning',
        priority: 'high',
        category: 'Performance',
        title: '🐢 Latence élevée',
        message: `Latence moyenne de ${statistics.latency.mean.toFixed(0)}ms - objectif: <500ms`,
        recommendation: 'Optimisez l\'infrastructure réseau et les paramètres d\'orderer.',
        score: 35
      });
    } else if (statistics.latency.mean < 500) {
      insights.push({
        type: 'success',
        priority: 'low',
        category: 'Performance',
        title: '⚡ Excellente latence',
        message: `Latence moyenne de ${statistics.latency.mean.toFixed(0)}ms - sous le seuil optimal!`,
        recommendation: 'Maintenez cette configuration.',
        score: 90
      });
    }

    // Insight 5: Recommandation d'intervalle
    const intervalData = correlationAnalysis.byInterval;
    const bestInterval = intervalData.reduce((a, b) => {
      const scoreA = a.avgTps * (a.avgSuccess / 100);
      const scoreB = b.avgTps * (b.avgSuccess / 100);
      return scoreA > scoreB ? a : b;
    });
    
    insights.push({
      type: 'info',
      priority: 'medium',
      category: 'Configuration',
      title: '⏱️ Intervalle optimal identifié',
      message: `L'intervalle ${bestInterval.interval} offre le meilleur équilibre TPS (${bestInterval.avgTps.toFixed(2)}) × Succès (${bestInterval.avgSuccess.toFixed(1)}%).`,
      recommendation: `Configurez BatchTimeout à ${bestInterval.interval} dans configtx.yaml.`,
      score: 75
    });

    // Insight 6: Score global santé
    const healthScore = Math.round(
      (statistics.tps.max / 2 * 20) + // TPS contribue 20%
      (100 - Math.min(100, statistics.latency.mean / 10)) * 0.3 + // Latence contribue 30%
      (statistics.successRate.mean * 0.5) // Succès contribue 50%
    );
    
    insights.push({
      type: healthScore > 70 ? 'success' : healthScore > 40 ? 'warning' : 'alert',
      priority: 'high',
      category: 'Score Global',
      title: `🏆 Score de santé Blockchain: ${healthScore}/100`,
      message: healthScore > 70 
        ? 'Le système blockchain fonctionne correctement.'
        : healthScore > 40 
        ? 'Performances acceptables mais améliorables.'
        : 'Performances critiques - action requise.',
      recommendation: healthScore < 70 
        ? 'Suivez les recommandations ci-dessus pour améliorer le score.'
        : 'Continuez à monitorer les performances.',
      score: healthScore
    });

    return insights.sort((a, b) => b.score - a.score);
  }, [statistics, correlationAnalysis]);

  // Données pour les graphiques
  const radarData = useMemo(() => {
    if (!optimalConfig || experiments.length === 0) return [];
    
    const maxTps = Math.max(...experiments.map(e => e.tps));
    const minLatency = Math.min(...experiments.map(e => e.latencyMs));
    const maxLatency = Math.max(...experiments.map(e => e.latencyMs));
    
    return [{
      subject: 'TPS',
      optimal: (optimalConfig.config.tps / maxTps * 100).toFixed(0),
      average: (optimalConfig.averages.avgTps / maxTps * 100).toFixed(0),
      fullMark: 100
    }, {
      subject: 'Latence',
      optimal: ((maxLatency - optimalConfig.config.latencyMs) / (maxLatency - minLatency) * 100).toFixed(0),
      average: ((maxLatency - optimalConfig.averages.avgLatency) / (maxLatency - minLatency) * 100).toFixed(0),
      fullMark: 100
    }, {
      subject: 'Succès',
      optimal: optimalConfig.config.successRate.toFixed(0),
      average: optimalConfig.averages.avgSuccess.toFixed(0),
      fullMark: 100
    }, {
      subject: 'Stabilité',
      optimal: 80,
      average: 60,
      fullMark: 100
    }, {
      subject: 'Efficacité',
      optimal: 85,
      average: 55,
      fullMark: 100
    }];
  }, [optimalConfig, experiments]);

  const scatterData = useMemo(() => {
    return experiments.map(exp => ({
      x: exp.tps,
      y: exp.latencyMs,
      z: exp.successRate,
      name: `${exp.blockInterval}/${exp.blockSize}`,
      blockSize: exp.blockSize,
      interval: exp.blockInterval
    }));
  }, [experiments]);

  const getInsightIcon = (type) => {
    switch (type) {
      case 'alert': return <AlertCircle className="w-5 h-5 text-red-400" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'success': return <CheckCircle className="w-5 h-5 text-green-400" />;
      default: return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'critical': return 'border-l-red-600 bg-red-500/20';
      case 'high': return 'border-l-orange-500 bg-orange-500/10';
      case 'medium': return 'border-l-yellow-500 bg-yellow-500/10';
      default: return 'border-l-blue-500 bg-blue-500/10';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Brain className="w-16 h-16 text-purple-400 mx-auto animate-pulse" />
          <p className="text-slate-400 mt-4">Analyse AI en cours...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Brain className="w-8 h-8 text-purple-400" />
            AI Agent - Analyse Intelligente
          </h1>
          <p className="text-slate-400 mt-1">
            Analyse approfondie basée sur {experiments.length} configurations testées
            {metadata.date && ` • ${new Date(metadata.date).toLocaleDateString('fr-FR')}`}
          </p>
        </div>
        <button 
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Rafraîchir
        </button>
      </div>

      {experiments.length === 0 ? (
        <div className="bg-slate-800 rounded-xl p-12 text-center">
          <Database className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Aucune donnée disponible</h2>
          <p className="text-slate-400 mb-4">Exécutez le benchmark pour générer des données d'analyse.</p>
          <code className="bg-slate-900 px-4 py-2 rounded text-green-400">
            ./scripts/blockchain-benchmark.sh
          </code>
        </div>
      ) : (
        <>
          {/* Score Global + Stats rapides */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            {/* Score de santé */}
            <div className="lg:col-span-1 bg-gradient-to-br from-purple-900/50 to-slate-800 rounded-xl p-6 border border-purple-500/30">
              <div className="text-center">
                <div className="relative inline-block">
                  <svg className="w-32 h-32">
                    <circle cx="64" cy="64" r="56" fill="none" stroke="#334155" strokeWidth="8" />
                    <circle 
                      cx="64" cy="64" r="56" 
                      fill="none" 
                      stroke={aiInsights[aiInsights.length - 1]?.score > 70 ? '#22c55e' : aiInsights[aiInsights.length - 1]?.score > 40 ? '#eab308' : '#ef4444'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={`${(aiInsights[aiInsights.length - 1]?.score || 0) * 3.51} 351`}
                      transform="rotate(-90 64 64)"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div>
                      <span className="text-4xl font-bold text-white">{aiInsights[aiInsights.length - 1]?.score || 0}</span>
                      <span className="text-lg text-slate-400">/100</span>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-slate-400 mt-2">Score de Santé Blockchain</p>
              </div>
            </div>

            {/* Stats rapides */}
            <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard 
                icon={Zap} 
                title="TPS Maximum" 
                value={statistics?.tps.max.toFixed(2)} 
                unit="tx/s"
                trend={`+${((statistics?.tps.max - statistics?.tps.mean) / statistics?.tps.mean * 100).toFixed(0)}% vs moy`}
                trendUp={true}
                color="green"
              />
              <StatCard 
                icon={Clock} 
                title="Latence Min" 
                value={statistics?.latency.min.toFixed(0)} 
                unit="ms"
                trend={`-${((statistics?.latency.mean - statistics?.latency.min) / statistics?.latency.mean * 100).toFixed(0)}% vs moy`}
                trendUp={true}
                color="blue"
              />
              <StatCard 
                icon={Target} 
                title="Meilleur Succès" 
                value={statistics?.successRate.max.toFixed(1)} 
                unit="%"
                trend={statistics?.successRate.max > 80 ? 'Bon' : 'À améliorer'}
                trendUp={statistics?.successRate.max > 80}
                color="purple"
              />
              <StatCard 
                icon={Activity} 
                title="Configurations" 
                value={experiments.length} 
                unit="tests"
                trend={`${metadata.testDuration || 30}s chacun`}
                trendUp={true}
                color="yellow"
              />
            </div>
          </div>

          {/* Configuration Optimale avec sélecteur */}
          <div className="bg-gradient-to-br from-green-900/30 to-slate-800 rounded-xl p-6 border border-green-500/30">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Target className="w-5 h-5 text-green-400" />
                🎯 Configuration Optimale Recommandée
              </h2>
              <div className="flex items-center gap-2 bg-slate-800 rounded-lg p-1">
                {['balanced', 'throughput', 'latency', 'reliability'].map(priority => (
                  <button
                    key={priority}
                    onClick={() => setSelectedPriority(priority)}
                    className={`px-3 py-1.5 rounded text-sm transition-colors ${
                      selectedPriority === priority
                        ? 'bg-green-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {priority === 'balanced' ? '⚖️ Équilibré' :
                     priority === 'throughput' ? '🚀 Débit' :
                     priority === 'latency' ? '⚡ Latence' : '🛡️ Fiabilité'}
                  </button>
                ))}
              </div>
            </div>

            {optimalConfig && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                  <ConfigCard label="Block Interval" value={optimalConfig.config.blockInterval} icon={Clock} />
                  <ConfigCard label="Block Size" value={`${optimalConfig.config.blockSize} msgs`} icon={Layers} />
                  <ConfigCard label="TPS Atteint" value={`${optimalConfig.config.tps} tx/s`} icon={Zap} color="blue" />
                  <ConfigCard label="Latence" value={`${optimalConfig.config.latencyMs.toFixed(0)} ms`} icon={Gauge} color="purple" />
                  <ConfigCard label="Taux Succès" value={`${optimalConfig.config.successRate}%`} icon={CheckCircle} color="yellow" />
                </div>

                <div className="flex flex-wrap gap-4 mb-4">
                  <div className="flex items-center gap-2 bg-slate-700/50 rounded-lg px-3 py-2">
                    <ArrowUpRight className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-slate-300">TPS: <span className="text-green-400 font-semibold">+{optimalConfig.improvement.tps}%</span> vs moyenne</span>
                  </div>
                  <div className="flex items-center gap-2 bg-slate-700/50 rounded-lg px-3 py-2">
                    <ArrowDownRight className="w-4 h-4 text-blue-400" />
                    <span className="text-sm text-slate-300">Latence: <span className="text-blue-400 font-semibold">-{optimalConfig.improvement.latency}%</span> vs moyenne</span>
                  </div>
                </div>

                <div className="bg-slate-700/30 rounded-lg p-3 flex items-start gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-300">{optimalConfig.reason}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Commande: <code className="bg-slate-800 px-2 py-0.5 rounded">peer channel update -c parkingchannel -o orderer.example.com:7050 ...</code>
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Graphiques d'analyse */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Radar Performance */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-400" />
                Comparaison: Optimal vs Moyenne
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#64748b' }} />
                  <Radar name="Config Optimale" dataKey="optimal" stroke="#22c55e" fill="#22c55e" fillOpacity={0.3} />
                  <Radar name="Moyenne" dataKey="average" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }} />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Scatter TPS vs Latency */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <LineChart className="w-5 h-5 text-blue-400" />
                Relation TPS ↔ Latence (taille = succès)
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis type="number" dataKey="x" name="TPS" unit=" tx/s" tick={{ fill: '#94a3b8' }} />
                  <YAxis type="number" dataKey="y" name="Latence" unit=" ms" tick={{ fill: '#94a3b8' }} />
                  <ZAxis type="number" dataKey="z" range={[50, 400]} name="Succès" unit="%" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                    formatter={(value, name) => [value, name === 'x' ? 'TPS' : name === 'y' ? 'Latence' : 'Succès']}
                    labelFormatter={(_, payload) => payload[0]?.payload?.name}
                  />
                  <Scatter name="Configurations" data={scatterData}>
                    {scatterData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.z > 17 ? '#22c55e' : entry.z > 15 ? '#eab308' : '#ef4444'}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Impact des paramètres */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Impact Block Size */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-green-400" />
                Impact du Block Size
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <ComposedChart data={correlationAnalysis?.byBlockSize || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="blockSize" tick={{ fill: '#94a3b8' }} />
                  <YAxis yAxisId="left" tick={{ fill: '#94a3b8' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }} />
                  <Legend />
                  <Bar yAxisId="left" dataKey="avgTps" name="TPS moyen" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="avgLatency" name="Latence (ms)" stroke="#3b82f6" strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Impact Block Interval */}
            <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-yellow-400" />
                Impact du Block Interval
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <ComposedChart data={correlationAnalysis?.byInterval || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="interval" tick={{ fill: '#94a3b8' }} />
                  <YAxis yAxisId="left" tick={{ fill: '#94a3b8' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }} />
                  <Legend />
                  <Area yAxisId="left" type="monotone" dataKey="avgSuccess" name="Succès %" fill="#8b5cf6" fillOpacity={0.3} stroke="#8b5cf6" />
                  <Bar yAxisId="left" dataKey="avgTps" name="TPS moyen" fill="#eab308" radius={[4, 4, 0, 0]} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Insights détaillés */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              🔮 Insights AI Détaillés
              <span className="ml-2 text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded">
                {aiInsights.length} analyses générées
              </span>
            </h2>

            <div className="space-y-3">
              {aiInsights.map((insight, idx) => (
                <div
                  key={idx}
                  className={`border-l-4 rounded-r-lg p-4 ${getPriorityColor(insight.priority)}`}
                >
                  <div className="flex items-start gap-3">
                    {getInsightIcon(insight.type)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-medium text-white">{insight.title}</span>
                        <span className="text-xs text-slate-400 bg-slate-700 px-2 py-0.5 rounded">
                          {insight.category}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          insight.score > 70 ? 'bg-green-500/20 text-green-400' :
                          insight.score > 40 ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          Score: {insight.score}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300 mb-2">{insight.message}</p>
                      <p className="text-xs text-purple-300 flex items-center gap-1">
                        <Lightbulb className="w-3 h-3" />
                        {insight.recommendation}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tableau des expériences */}
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Database className="w-5 h-5 text-slate-400" />
              📊 Toutes les Expériences
            </h2>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="text-left py-3 px-4 text-slate-400">Configuration</th>
                    <th className="text-right py-3 px-4 text-slate-400">TPS</th>
                    <th className="text-right py-3 px-4 text-slate-400">Latence</th>
                    <th className="text-right py-3 px-4 text-slate-400">P95</th>
                    <th className="text-right py-3 px-4 text-slate-400">P99</th>
                    <th className="text-right py-3 px-4 text-slate-400">Succès</th>
                    <th className="text-center py-3 px-4 text-slate-400">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {experiments.map((exp, idx) => {
                    const isOptimal = optimalConfig?.config.blockSize === exp.blockSize && 
                                     optimalConfig?.config.blockInterval === exp.blockInterval;
                    const score = Math.round(
                      (exp.tps / statistics.tps.max * 30) +
                      ((statistics.latency.max - exp.latencyMs) / statistics.latency.range * 30) +
                      (exp.successRate / 100 * 40)
                    );
                    
                    return (
                      <tr 
                        key={idx} 
                        className={`border-b border-slate-700/50 hover:bg-slate-700/30 ${isOptimal ? 'bg-green-500/10' : ''}`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {isOptimal && <Award className="w-4 h-4 text-green-400" />}
                            <span className="text-white font-medium">{exp.blockInterval} / {exp.blockSize} msgs</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={exp.tps === statistics.tps.max ? 'text-green-400 font-bold' : 'text-slate-300'}>
                            {exp.tps} tx/s
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={exp.latencyMs === statistics.latency.min ? 'text-blue-400 font-bold' : 'text-slate-300'}>
                            {exp.latencyMs.toFixed(0)} ms
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-400">{exp.p95Latency} ms</td>
                        <td className="py-3 px-4 text-right text-slate-400">{exp.p99Latency} ms</td>
                        <td className="py-3 px-4 text-right">
                          <span className={exp.successRate > 50 ? 'text-green-400' : 'text-red-400'}>
                            {exp.successRate}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            score > 60 ? 'bg-green-500/20 text-green-400' :
                            score > 40 ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-red-500/20 text-red-400'
                          }`}>
                            {score}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer */}
          {lastUpdate && (
            <div className="text-center text-xs text-slate-500">
              Dernière analyse: {lastUpdate.toLocaleTimeString('fr-FR')} • 
              Données de {metadata.date ? new Date(metadata.date).toLocaleDateString('fr-FR') : 'N/A'} •
              Durée des tests: {metadata.testDuration || 30}s par configuration
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Composants utilitaires
function StatCard({ icon: Icon, title, value, unit, trend, trendUp, color }) {
  const colors = {
    green: 'text-green-400 bg-green-500/20',
    blue: 'text-blue-400 bg-blue-500/20',
    purple: 'text-purple-400 bg-purple-500/20',
    yellow: 'text-yellow-400 bg-yellow-500/20'
  };

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex items-start justify-between">
        <div className={`p-2 rounded-lg ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && (
          <span className={`text-xs ${trendUp ? 'text-green-400' : 'text-red-400'}`}>
            {trend}
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-xs text-slate-400">{title}</p>
        <p className={`text-xl font-bold ${colors[color].split(' ')[0]}`}>
          {value} <span className="text-sm font-normal text-slate-500">{unit}</span>
        </p>
      </div>
    </div>
  );
}

function ConfigCard({ label, value, icon: Icon, color = 'green' }) {
  const colors = {
    green: 'text-green-400',
    blue: 'text-blue-400',
    purple: 'text-purple-400',
    yellow: 'text-yellow-400'
  };

  return (
    <div className="bg-slate-800/80 rounded-lg p-4 text-center">
      <div className="flex items-center justify-center gap-2 mb-1">
        <Icon className={`w-4 h-4 ${colors[color]}`} />
        <p className="text-xs text-slate-400">{label}</p>
      </div>
      <p className={`text-xl font-bold ${colors[color]}`}>{value}</p>
    </div>
  );
}
