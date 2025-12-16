'use strict';

const express = require('express');
const router = express.Router();
const simulatorController = require('../controllers/simulator.controller');

// Get simulator status
router.get('/status', (req, res) => simulatorController.getStatus(req, res));

// Get simulator stats
router.get('/stats', (req, res) => simulatorController.getStats(req, res));

// Start simulator
router.post('/start', (req, res) => simulatorController.start(req, res));

// Stop simulator
router.post('/stop', (req, res) => simulatorController.stop(req, res));

// Update simulator config
router.post('/config', (req, res) => simulatorController.updateConfig(req, res));

// Generate burst of events (load testing)
router.post('/burst', (req, res) => simulatorController.generateBurst(req, res));

// Reset simulator stats
router.post('/reset', (req, res) => simulatorController.resetStats(req, res));

module.exports = router;
