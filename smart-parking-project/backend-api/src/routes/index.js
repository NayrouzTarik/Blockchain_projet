'use strict';

const express = require('express');
const router = express.Router();

// Import all routes
const parkingRoutes = require('./parking.routes');
const chargingRoutes = require('./charging.routes');
const experimentRoutes = require('./experiment.routes');
const metricsRoutes = require('./metrics.routes');
const simulatorRoutes = require('./simulator.routes');

// Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// API info
router.get('/', (req, res) => {
    res.json({
        name: 'Smart Parking & EV Charging API',
        version: '1.0.0',
        description: 'Backend API for blockchain-based smart parking system with performance experiments',
        endpoints: {
            parking: '/api/parking',
            charging: '/api/charging',
            experiments: '/api/experiments',
            metrics: '/api/metrics',
            simulator: '/api/simulator'
        },
        websocket: 'ws://localhost:3001',
        documentation: '/api/docs'
    });
});

// Mount routes
router.use('/parking', parkingRoutes);
router.use('/charging', chargingRoutes);
router.use('/experiments', experimentRoutes);
router.use('/metrics', metricsRoutes);
router.use('/simulator', simulatorRoutes);

module.exports = router;
