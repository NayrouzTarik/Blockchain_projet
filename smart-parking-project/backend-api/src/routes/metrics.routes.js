'use strict';

const express = require('express');
const router = express.Router();
const metricsController = require('../controllers/metrics.controller');

// Get all metrics
router.get('/', (req, res) => metricsController.getAllMetrics(req, res));

// Get metrics summary (for dashboard)
router.get('/summary', (req, res) => metricsController.getSummary(req, res));

// Get TPS metrics
router.get('/tps', (req, res) => metricsController.getTPS(req, res));

// Get latency metrics
router.get('/latency', (req, res) => metricsController.getLatency(req, res));

// Get throughput metrics
router.get('/throughput', (req, res) => metricsController.getThroughput(req, res));

// Get block metrics
router.get('/blocks', (req, res) => metricsController.getBlockMetrics(req, res));

// Get historical metrics
router.get('/history', (req, res) => metricsController.getHistory(req, res));

// Prometheus-compatible endpoint
router.get('/prometheus', (req, res) => metricsController.getPrometheusMetrics(req, res));

// Reset all metrics
router.post('/reset', (req, res) => metricsController.resetMetrics(req, res));

module.exports = router;
