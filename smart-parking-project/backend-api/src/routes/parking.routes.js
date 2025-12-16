'use strict';

const express = require('express');
const router = express.Router();
const parkingController = require('../controllers/parking.controller');

// Get all parking spots
router.get('/spots', (req, res) => parkingController.getAllSpots(req, res));

// Get spot by ID
router.get('/spots/:spotId', (req, res) => parkingController.getSpot(req, res));

// Reserve a spot (using params)
router.post('/spots/:spotId/reserve', (req, res) => parkingController.reserveSpot(req, res));

// Occupy a spot (using params)
router.post('/spots/:spotId/occupy', (req, res) => parkingController.occupySpot(req, res));

// Liberate a spot (using params)
router.post('/spots/:spotId/liberate', (req, res) => parkingController.liberateSpot(req, res));

// Mark spot as mal-garé (illegally parked)
router.post('/spots/:spotId/malgare', (req, res) => parkingController.markMalGare(req, res));

// Get zone statistics
router.get('/stats/zones', (req, res) => parkingController.getZoneStats(req, res));

// Get overall statistics
router.get('/stats', (req, res) => parkingController.getStats(req, res));

// Initialize ledger (for testing)
router.post('/init', (req, res) => parkingController.initLedger(req, res));

// Reset all spots to available (re-initialize ledger)
router.post('/reset', (req, res) => parkingController.resetLedger(req, res));

// ============ SIMPLIFIED SIMULATOR ENDPOINTS ============
// These handle the full reserve→occupy and liberate flow automatically

// POST /parking/reserve - Simplified reserve (body: userId, spotId, duration, paymentMethod)
router.post('/reserve', (req, res) => parkingController.simpleReserve(req, res));

// POST /parking/occupy - Simplified occupy (body: userId OR reservationId, spotId, vehicleId)
router.post('/occupy', (req, res) => parkingController.simpleOccupy(req, res));

// POST /parking/release - Simplified liberate (body: spotId, userId)
router.post('/release', (req, res) => parkingController.simpleRelease(req, res));

module.exports = router;
