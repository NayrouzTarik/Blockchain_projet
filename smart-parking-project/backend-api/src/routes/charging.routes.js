'use strict';

const express = require('express');
const router = express.Router();
const chargingController = require('../controllers/charging.controller');

// Get all charging stations
router.get('/stations', (req, res) => chargingController.getAllStations(req, res));

// Get station by ID
router.get('/stations/:stationId', (req, res) => chargingController.getStation(req, res));

// Start charging session
router.post('/stations/:stationId/start', (req, res) => chargingController.startCharging(req, res));

// Stop charging session
router.post('/stations/:stationId/stop', (req, res) => chargingController.stopCharging(req, res));

// Get active charging session
router.get('/stations/:stationId/session', (req, res) => chargingController.getSession(req, res));

// Get charging statistics
router.get('/stats', (req, res) => chargingController.getStats(req, res));

// Initialize ledger (for testing)
router.post('/init', (req, res) => chargingController.initLedger(req, res));

// ============ SIMPLIFIED SIMULATOR ENDPOINTS ============
// POST /charging/start - Simplified start (body: stationId, userId, vehicleId, targetKwh)
router.post('/start', (req, res) => chargingController.simpleStart(req, res));

// POST /charging/stop - Simplified stop (body: stationId, finalKwh)
router.post('/stop', (req, res) => chargingController.simpleStop(req, res));

module.exports = router;
