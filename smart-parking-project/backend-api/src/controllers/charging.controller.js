'use strict';

const blockchainService = require('../services/blockchain.service');
const websocketService = require('../services/websocket.service');
const logger = require('../utils/logger');

class ChargingController {
    /**
     * GET /api/charging/stations
     * Get all charging stations
     */
    async getAllStations(req, res) {
        try {
            const stations = await blockchainService.getAllChargingStations();
            res.json({
                success: true,
                count: stations.length,
                data: stations
            });
        } catch (error) {
            logger.error('Error getting all stations:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/charging/stations/:stationId
     * Get a specific charging station
     */
    async getStation(req, res) {
        try {
            const { stationId } = req.params;
            const station = await blockchainService.getChargingStation(stationId);
            res.json({
                success: true,
                data: station
            });
        } catch (error) {
            logger.error(`Error getting station ${req.params.stationId}:`, error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/charging/stations/available
     * Get available charging stations with optional filters
     */
    async getAvailableStations(req, res) {
        try {
            const { zone, chargerType } = req.query;
            const stations = await blockchainService.queryAvailableStations(zone || '', chargerType || '');
            res.json({
                success: true,
                count: stations.length,
                data: stations
            });
        } catch (error) {
            logger.error('Error getting available stations:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/charging/start
     * Start a charging session
     */
    async startCharging(req, res) {
        try {
            const { userId, stationId, vehicleId, targetKwh, paymentMethod } = req.body;
            
            if (!userId || !stationId || !vehicleId || !targetKwh || !paymentMethod) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: userId, stationId, vehicleId, targetKwh, paymentMethod'
                });
            }
            
            const result = await blockchainService.startCharging(
                userId, 
                stationId, 
                vehicleId, 
                targetKwh, 
                paymentMethod
            );
            
            // Emit WebSocket event
            websocketService.emitChargingEvent('started', {
                stationId,
                userId,
                vehicleId,
                sessionId: result.sessionId,
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error starting charging:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/charging/stop
     * Stop a charging session
     */
    async stopCharging(req, res) {
        try {
            const { sessionId } = req.body;
            
            if (!sessionId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required field: sessionId'
                });
            }
            
            const result = await blockchainService.stopCharging(sessionId);
            
            // Emit WebSocket event
            websocketService.emitChargingEvent('stopped', {
                sessionId,
                stationId: result.stationId,
                totalCost: result.totalCost,
                energyDelivered: result.energyDelivered,
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error stopping charging:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/charging/session/:sessionId
     * Get charging session details
     */
    async getSession(req, res) {
        try {
            const { sessionId } = req.params;
            const session = await blockchainService.getChargingSession(sessionId);
            res.json({
                success: true,
                data: session
            });
        } catch (error) {
            logger.error(`Error getting session ${req.params.sessionId}:`, error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/charging/stats
     * Get charging statistics
     */
    async getStats(req, res) {
        try {
            // getAllChargingStations already returns parsed JSON
            const stations = await blockchainService.getAllChargingStations();
            
            // Handle case where stations might be empty or not an array
            const stationsArray = Array.isArray(stations) ? stations : [];
            
            const stats = {
                total: stationsArray.length,
                available: stationsArray.filter(s => s.status === 'DISPONIBLE' || s.status === 'AVAILABLE').length,
                charging: stationsArray.filter(s => s.status === 'EN_CHARGE' || s.status === 'CHARGING').length,
                maintenance: stationsArray.filter(s => s.status === 'MAINTENANCE').length
            };
            
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            logger.error('Error getting charging stats:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/charging/init
     * Initialize the charging ledger
     */
    async initLedger(req, res) {
        try {
            const result = await blockchainService.submitTransaction('chargingContract', 'initLedger', []);
            res.json({
                success: true,
                message: 'Charging ledger initialized',
                data: result
            });
        } catch (error) {
            logger.error('Error initializing charging ledger:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    // ============ SIMPLIFIED SIMULATOR METHODS ============

    /**
     * POST /api/charging/start
     * Simplified start charging - stores sessionId for later stop
     */
    async simpleStart(req, res) {
        try {
            const { stationId, userId, vehicleId, targetKwh = 30, paymentMethod = 'CREDIT_CARD' } = req.body;
            
            if (!stationId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required field: stationId'
                });
            }
            
            const actualUserId = userId || `USER_${Date.now()}`;
            const actualVehicleId = vehicleId || `EV_${Date.now()}`;
            
            const result = await blockchainService.startCharging(
                actualUserId,
                stationId,
                actualVehicleId,
                targetKwh,
                paymentMethod
            );
            
            // Store session for this station
            if (!this.activeSessions) this.activeSessions = new Map();
            this.activeSessions.set(stationId, {
                sessionId: result.sessionId,
                userId: actualUserId,
                vehicleId: actualVehicleId
            });
            
            // Emit WebSocket event
            websocketService.emitChargingEvent('started', {
                stationId,
                userId: actualUserId,
                vehicleId: actualVehicleId,
                sessionId: result.sessionId,
                timestamp: new Date().toISOString()
            });
            
            logger.info(`Simple start charging: ${stationId} -> ${result.sessionId}`);
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error in simple start charging:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/charging/stop
     * Simplified stop charging - uses stored sessionId
     */
    async simpleStop(req, res) {
        try {
            const { stationId, sessionId, finalKwh } = req.body;
            
            if (!stationId && !sessionId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required field: stationId or sessionId'
                });
            }
            
            // Get stored session info
            if (!this.activeSessions) this.activeSessions = new Map();
            const session = this.activeSessions.get(stationId);
            
            const actualSessionId = sessionId || session?.sessionId;
            if (!actualSessionId) {
                return res.status(400).json({
                    success: false,
                    error: `No active session found for station ${stationId}`
                });
            }
            
            const actualFinalKwh = finalKwh || (Math.random() * 40 + 10).toFixed(2);
            
            const result = await blockchainService.stopCharging(actualSessionId, actualFinalKwh);
            
            // Clear the session
            this.activeSessions.delete(stationId);
            
            // Emit WebSocket event
            websocketService.emitChargingEvent('stopped', {
                stationId,
                sessionId: actualSessionId,
                totalCost: result.receipt?.totalCost || 0,
                energyDelivered: actualFinalKwh,
                timestamp: new Date().toISOString()
            });
            
            logger.info(`Simple stop charging: ${stationId}`);
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error in simple stop charging:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = new ChargingController();
