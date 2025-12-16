'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const axios = require('axios');
const PredictionEngine = require('./prediction-engine');
const RecommendationEngine = require('./recommendation-engine');
const ExperimentAnalyzer = require('./experiment-analyzer');

const app = express();
const PORT = process.env.PORT || 3002;
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const WS_URL = process.env.WS_URL || 'ws://localhost:3001';

// Middleware
app.use(cors());
app.use(express.json());

// Initialize engines
const predictionEngine = new PredictionEngine();
const recommendationEngine = new RecommendationEngine();
const experimentAnalyzer = new ExperimentAnalyzer();

// WebSocket connection to backend
let ws;
let reconnectInterval;

function connectWebSocket() {
    console.log('Connecting to WebSocket:', WS_URL);
    
    ws = new WebSocket(WS_URL);
    
    ws.on('open', () => {
        console.log('✅ Connected to backend WebSocket');
        if (reconnectInterval) {
            clearInterval(reconnectInterval);
            reconnectInterval = null;
        }
    });
    
    ws.on('message', (data) => {
        try {
            const message = JSON.parse(data);
            handleMessage(message);
        } catch (error) {
            console.error('Error parsing message:', error);
        }
    });
    
    ws.on('close', () => {
        console.log('WebSocket disconnected, attempting reconnect...');
        if (!reconnectInterval) {
            reconnectInterval = setInterval(connectWebSocket, 5000);
        }
    });
    
    ws.on('error', (error) => {
        console.error('WebSocket error:', error.message);
    });
}

function handleMessage(message) {
    const { type, data, timestamp } = message;
    
    // Feed data to prediction engine
    if (type === 'metrics.update') {
        predictionEngine.addMetricsData(data);
    }
    
    if (type.includes('parking') || type.includes('charging')) {
        predictionEngine.addEventData({ type, data, timestamp });
    }
}

// API Endpoints

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'AI Agent',
        connected: ws?.readyState === WebSocket.OPEN
    });
});

// Get parking availability prediction
app.get('/api/predictions/parking', async (req, res) => {
    try {
        const { zone, time } = req.query;
        const prediction = predictionEngine.predictParkingAvailability(zone, time);
        res.json({
            success: true,
            data: prediction
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get performance prediction
app.get('/api/predictions/performance', async (req, res) => {
    try {
        const { tps } = req.query;
        const prediction = predictionEngine.predictPerformance(parseFloat(tps));
        res.json({
            success: true,
            data: prediction
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get blockchain config recommendation
app.get('/api/recommendations/blockchain', async (req, res) => {
    try {
        const { targetTps, maxLatency } = req.query;
        const recommendation = recommendationEngine.recommendBlockchainConfig({
            targetTps: parseFloat(targetTps) || 10,
            maxLatency: parseFloat(maxLatency) || 500
        });
        res.json({
            success: true,
            data: recommendation
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get optimal parking spot recommendation
app.get('/api/recommendations/parking', async (req, res) => {
    try {
        // Fetch current parking data
        const response = await axios.get(`${BACKEND_URL}/api/parking/spots`);
        const spots = response.data.data || [];
        
        const recommendation = recommendationEngine.recommendParkingSpot(spots);
        res.json({
            success: true,
            data: recommendation
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Analyze experiment results
app.post('/api/analysis/experiment', async (req, res) => {
    try {
        const { experimentId } = req.body;
        
        // Fetch experiment data
        const response = await axios.get(`${BACKEND_URL}/api/experiments/${experimentId}`);
        const experiment = response.data.data;
        
        const analysis = predictionEngine.analyzeExperiment(experiment);
        res.json({
            success: true,
            data: analysis
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get insights from collected data AND experiment analysis
app.get('/api/insights', async (req, res) => {
    try {
        // Combiner les insights temps-réel avec l'analyse des expériences
        const realtimeInsights = predictionEngine.generateInsights();
        const experimentInsights = experimentAnalyzer.generateInsights();
        
        // Fusionner les insights
        const combinedInsights = {
            generatedAt: new Date().toISOString(),
            insights: [
                ...(experimentInsights.insights || []),
                ...(realtimeInsights.insights || [])
            ].slice(0, 6), // Limiter à 6 insights
            dataStatus: realtimeInsights.dataStatus,
            experimentsAnalyzed: experimentInsights.basedOnExperiments || 0
        };
        
        res.json({
            success: true,
            data: combinedInsights
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============================================
// EXPERIMENT ANALYSIS ENDPOINTS (Real Data)
// ============================================

// Get all experiments data
app.get('/api/experiments', async (req, res) => {
    try {
        const data = experimentAnalyzer.getExperiments();
        res.json({
            success: true,
            data
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get full analysis of experiments
app.get('/api/experiments/analysis', async (req, res) => {
    try {
        const analysis = experimentAnalyzer.getFullAnalysis();
        res.json({
            success: true,
            data: analysis
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get block size impact analysis
app.get('/api/experiments/block-size-impact', async (req, res) => {
    try {
        const analysis = experimentAnalyzer.analyzeBlockSizeImpact();
        res.json({
            success: true,
            data: analysis
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get block frequency impact analysis
app.get('/api/experiments/block-frequency-impact', async (req, res) => {
    try {
        const analysis = experimentAnalyzer.analyzeBlockFrequencyImpact();
        res.json({
            success: true,
            data: analysis
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get optimal configuration
app.get('/api/experiments/optimal', async (req, res) => {
    try {
        const { priority } = req.query; // balanced, throughput, latency, reliability
        const optimal = experimentAnalyzer.findOptimalConfiguration(priority || 'balanced');
        res.json({
            success: true,
            data: optimal
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Reload experiments data
app.post('/api/experiments/reload', async (req, res) => {
    try {
        const count = experimentAnalyzer.reload();
        res.json({
            success: true,
            data: { experimentsLoaded: count }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Compare blockchain configurations
app.post('/api/analysis/compare-configs', async (req, res) => {
    try {
        const { configs } = req.body; // Array of experiment results with different configs
        const comparison = predictionEngine.compareConfigurations(configs);
        res.json({
            success: true,
            data: comparison
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🤖 AI Agent running on port ${PORT}`);
    console.log('');
    console.log('📡 API Endpoints:');
    console.log(`   - Experiments:     http://localhost:${PORT}/api/experiments`);
    console.log(`   - Analysis:        http://localhost:${PORT}/api/experiments/analysis`);
    console.log(`   - Optimal Config:  http://localhost:${PORT}/api/experiments/optimal`);
    console.log('');
    console.log(`   - Health:          http://localhost:${PORT}/health`);
    console.log(`   - Predictions:     http://localhost:${PORT}/api/predictions/*`);
    console.log(`   - Recommendations: http://localhost:${PORT}/api/recommendations/*`);
    console.log(`   - Analysis:        http://localhost:${PORT}/api/analysis/*`);
    console.log(`   - Insights:        http://localhost:${PORT}/api/insights`);
    console.log('');
    
    // Connect to backend WebSocket
    connectWebSocket();
});

module.exports = app;
