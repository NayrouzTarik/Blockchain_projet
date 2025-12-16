'use strict';

const blockchainService = require('../services/blockchain.service');
const websocketService = require('../services/websocket.service');
const logger = require('../utils/logger');

class ParkingController {
    /**
     * GET /api/parking/spots
     * Get all parking spots
     */
    async getAllSpots(req, res) {
        try {
            const spots = await blockchainService.getAllParkingSpots();
            res.json({
                success: true,
                count: spots.length,
                data: spots
            });
        } catch (error) {
            logger.error('Error getting all spots:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/parking/spots/:spotId
     * Get a specific parking spot
     */
    async getSpot(req, res) {
        try {
            const { spotId } = req.params;
            const spot = await blockchainService.getParkingSpot(spotId);
            res.json({
                success: true,
                data: spot
            });
        } catch (error) {
            logger.error(`Error getting spot ${req.params.spotId}:`, error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/parking/spots/available
     * Get available parking spots with optional filters
     */
    async getAvailableSpots(req, res) {
        try {
            const { zone, features } = req.query;
            const spots = await blockchainService.queryAvailableSpots(zone || '', features || '');
            res.json({
                success: true,
                count: spots.length,
                data: spots
            });
        } catch (error) {
            logger.error('Error getting available spots:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/parking/reserve
     * Reserve a parking spot
     */
    async reserveSpot(req, res) {
        try {
            const { userId, spotId, duration, paymentMethod } = req.body;
            
            if (!userId || !spotId || !duration || !paymentMethod) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: userId, spotId, duration, paymentMethod'
                });
            }
            
            const result = await blockchainService.reserveSpot(userId, spotId, duration, paymentMethod);
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('reserved', {
                spotId,
                userId,
                reservationId: result.reservationId,
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error reserving spot:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/parking/occupy
     * Occupy a reserved parking spot
     */
    async occupySpot(req, res) {
        try {
            const { reservationId, vehicleId } = req.body;
            
            if (!reservationId || !vehicleId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: reservationId, vehicleId'
                });
            }
            
            const result = await blockchainService.occupySpot(reservationId, vehicleId);
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('occupied', {
                spotId: result.spotId,
                vehicleId,
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error occupying spot:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/parking/liberate
     * Free a parking spot
     */
    async liberateSpot(req, res) {
        try {
            const { spotId, userId } = req.body;
            
            if (!spotId || !userId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: spotId, userId'
                });
            }
            
            const result = await blockchainService.liberateSpot(spotId, userId);
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('liberated', {
                spotId,
                userId,
                cost: result.totalCost,
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error liberating spot:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/parking/mal-gare
     * Report a badly parked vehicle
     */
    async reportMalGare(req, res) {
        try {
            const { spotId, agentId, photoUrl, description } = req.body;
            
            if (!spotId || !agentId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: spotId, agentId'
                });
            }
            
            const result = await blockchainService.markMalGare(
                spotId, 
                agentId, 
                photoUrl || '', 
                description || ''
            );
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('mal-gare', {
                spotId,
                agentId,
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error reporting mal gare:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/parking/zones/stats
     * Get zone statistics
     */
    async getZoneStats(req, res) {
        try {
            const stats = await blockchainService.getZoneStats();
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            logger.error('Error getting zone stats:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/parking/stats
     * Get overall parking statistics
     */
    async getStats(req, res) {
        try {
            // getAllParkingSpots already returns parsed JSON
            const spots = await blockchainService.getAllParkingSpots();
            
            // Handle case where spots might be empty or not an array
            const spotsArray = Array.isArray(spots) ? spots : [];
            
            const stats = {
                total: spotsArray.length,
                available: spotsArray.filter(s => s.status === 'DISPONIBLE' || s.status === 'AVAILABLE').length,
                reserved: spotsArray.filter(s => s.status === 'RESERVE' || s.status === 'RESERVED').length,
                occupied: spotsArray.filter(s => s.status === 'OCCUPE' || s.status === 'OCCUPIED').length,
                malGare: spotsArray.filter(s => s.status === 'MAL_GARE').length
            };
            
            res.json({
                success: true,
                data: stats
            });
        } catch (error) {
            logger.error('Error getting stats:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/parking/init
     * Initialize the ledger
     */
    async initLedger(req, res) {
        try {
            const result = await blockchainService.submitTransaction('parkingContract', 'initLedger', []);
            res.json({
                success: true,
                message: 'Parking ledger initialized',
                data: result
            });
        } catch (error) {
            logger.error('Error initializing ledger:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/parking/reset
     * Reset the ledger - re-initialize all spots to AVAILABLE
     * This clears all reservations and occupations
     */
    async resetLedger(req, res) {
        try {
            logger.info('Resetting parking ledger...');
            
            // Clear local state maps
            if (this.spotReservations) this.spotReservations.clear();
            if (this.occupiedSpots) this.occupiedSpots.clear();
            
            // Re-initialize the ledger on blockchain
            const result = await blockchainService.submitTransaction('parkingContract', 'initLedger', []);
            
            // Check if blockchain transaction actually succeeded
            if (!result.success) {
                logger.error('Blockchain ledger reset failed:', result.error);
                return res.status(500).json({
                    success: false,
                    error: `Blockchain reset failed: ${result.error}`
                });
            }
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('ledger-reset', {
                timestamp: new Date().toISOString(),
                message: 'All spots reset to AVAILABLE'
            });
            
            logger.info('Parking ledger reset successfully');
            
            res.json({
                success: true,
                message: 'Parking ledger reset - all 100 spots now AVAILABLE',
                data: result.data
            });
        } catch (error) {
            logger.error('Error resetting ledger:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * POST /api/parking/spots/:spotId/malgare
     * Mark spot as mal garé
     * Chaincode signature: markMalGare(ctx, spotId, reportedBy, vehicleId, photoUrl, description)
     */
    async markMalGare(req, res) {
        try {
            const { spotId } = req.params;
            const { agentId, vehicleId, photoUrl, description } = req.body;
            
            if (!agentId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required field: agentId'
                });
            }
            
            // Convert spotId to chaincode format
            const chaincodeSpotId = this._convertSpotId(spotId);
            
            // Args: spotId, reportedBy, vehicleId, photoUrl, description
            const result = await blockchainService.submitTransaction(
                'parkingContract',
                'markMalGare',
                [chaincodeSpotId, agentId, vehicleId || 'UNKNOWN', photoUrl || '', description || 'Signalé depuis le simulateur']
            );
            
            if (!result.success) {
                return res.status(400).json({
                    success: false,
                    error: result.error || 'Failed to mark mal garé'
                });
            }
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('mal-gare', {
                spotId,
                agentId,
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                data: result.data
            });
        } catch (error) {
            logger.error('Error marking mal gare:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    // ============ SIMPLIFIED SIMULATOR METHODS ============
    // These maintain state for the reserve→occupy flow

    /**
     * Convert frontend spotId (A01, B12) to chaincode format (SPOT_A_1, SPOT_B_12)
     */
    _convertSpotId(frontendId) {
        // If already in chaincode format, return as-is
        if (frontendId.startsWith('SPOT_')) return frontendId;
        
        // Convert A01 -> SPOT_A_1, B12 -> SPOT_B_12
        const zone = frontendId.charAt(0);
        const num = parseInt(frontendId.slice(1), 10);
        return `SPOT_${zone}_${num}`;
    }

    /**
     * POST /api/parking/reserve
     * Simplified reserve - stores reservationId for later occupy
     */
    async simpleReserve(req, res) {
        try {
            const { spotId, userId, duration = 60, paymentMethod = 'CREDIT_CARD' } = req.body;
            
            if (!spotId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required field: spotId'
                });
            }
            
            const actualUserId = userId || `USER_${Date.now()}`;
            const chaincodeSpotId = this._convertSpotId(spotId);
            
            const result = await blockchainService.reserveSpot(
                actualUserId, 
                chaincodeSpotId, 
                duration, 
                paymentMethod
            );
            
            // Store reservation for this spot (use original spotId as key)
            if (!this.spotReservations) this.spotReservations = new Map();
            this.spotReservations.set(spotId, {
                reservationId: result.reservationId,
                chaincodeSpotId,
                userId: actualUserId
            });
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('reserved', {
                spotId,
                chaincodeSpotId,
                userId: actualUserId,
                reservationId: result.reservationId,
                timestamp: new Date().toISOString()
            });
            
            logger.info(`Simple reserve: ${spotId} (${chaincodeSpotId}) -> ${result.reservationId}`);
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error in simple reserve:', error);
            res.status(500).json({
                success: false,
                error: error.message || String(error)
            });
        }
    }

    /**
     * POST /api/parking/occupy
     * Simplified occupy - uses stored reservationId or creates reservation first
     * Handles case where spot might already be in different state on blockchain
     */
    async simpleOccupy(req, res) {
        try {
            const { spotId, vehicleId, userId, vehicleType = 'normal' } = req.body;
            
            if (!spotId || !vehicleId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: spotId, vehicleId'
                });
            }
            
            const chaincodeSpotId = this._convertSpotId(spotId);
            
            // First, check the actual state of the spot on blockchain
            let spotState;
            try {
                spotState = await blockchainService.getParkingSpot(chaincodeSpotId);
                logger.info(`Spot ${chaincodeSpotId} state: ${spotState?.status}`);
            } catch (err) {
                logger.warn(`Could not get spot state: ${err.message}`);
            }
            
            // If spot is already OCCUPIED, return error
            if (spotState && (spotState.status === 'OCCUPIED' || spotState.status === 'OCCUPE')) {
                return res.status(400).json({
                    success: false,
                    error: `La place ${spotId} est déjà occupée sur la blockchain`
                });
            }
            
            // Check if we have a reservation for this spot
            if (!this.spotReservations) this.spotReservations = new Map();
            let reservation = this.spotReservations.get(spotId);
            
            // Check if spot already has a reservation on blockchain
            if (!reservation && spotState && (spotState.status === 'RESERVED' || spotState.status === 'RESERVE')) {
                // Check if reservation is expired
                if (spotState.currentReservation) {
                    const expiresAt = new Date(spotState.currentReservation.expiresAt);
                    if (expiresAt > new Date()) {
                        // Reservation still valid, use it
                        reservation = {
                            reservationId: spotState.currentReservation.reservationId,
                            userId: spotState.currentReservation.userId
                        };
                        logger.info(`Using existing blockchain reservation: ${reservation.reservationId}`);
                    } else {
                        // Reservation expired - need to liberate and re-reserve
                        logger.info(`Reservation expired for ${spotId}, will create new one`);
                        // The chaincode will handle the expired reservation
                    }
                }
            }
            
            // If still no reservation, create one first
            if (!reservation) {
                const actualUserId = userId || `USER_${Date.now()}`;
                try {
                    const reserveResult = await blockchainService.reserveSpot(
                        actualUserId,
                        chaincodeSpotId,
                        60,
                        'CREDIT_CARD'
                    );
                    reservation = {
                        reservationId: reserveResult.reservationId,
                        userId: actualUserId
                    };
                    logger.info(`Auto-created reservation for ${spotId}: ${reservation.reservationId}`);
                } catch (reserveError) {
                    logger.error(`Failed to auto-reserve spot ${spotId}: ${reserveError.message}`);
                    return res.status(400).json({
                        success: false,
                        error: `Impossible de réserver la place ${spotId}: ${reserveError.message}`
                    });
                }
            }
            
            // Now occupy with the reservation - pass vehicleType for EV violation check
            const result = await blockchainService.occupySpot(
                reservation.reservationId,
                vehicleId,
                vehicleType // Pass vehicleType to chaincode (EV or NORMAL)
            );
            
            // Clear the reservation
            this.spotReservations.delete(spotId);
            
            // Track occupied spot
            if (!this.occupiedSpots) this.occupiedSpots = new Map();
            this.occupiedSpots.set(spotId, {
                chaincodeSpotId,
                userId: reservation.userId,
                vehicleId,
                vehicleType,
                sessionId: result.sessionId
            });
            
            // Check for EV violation in result
            const evViolation = result.evViolation || false;
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('occupied', {
                spotId,
                chaincodeSpotId,
                vehicleId,
                vehicleType,
                sessionId: result.sessionId,
                evViolation,
                priceMultiplier: result.priceMultiplier || 1,
                timestamp: new Date().toISOString()
            });
            
            logger.info(`Simple occupy: ${spotId} (${chaincodeSpotId}) with ${vehicleId} (${vehicleType})${evViolation ? ' - EV VIOLATION!' : ''}`);
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error in simple occupy:', error);
            res.status(500).json({
                success: false,
                error: error.message || String(error)
            });
        }
    }

    /**
     * POST /api/parking/release
     * Simplified liberate - gets userId from blockchain state
     */
    async simpleRelease(req, res) {
        try {
            const { spotId, userId } = req.body;
            
            if (!spotId) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required field: spotId'
                });
            }
            
            const chaincodeSpotId = this._convertSpotId(spotId);
            
            // Get actual spot state from blockchain to find current occupant
            let spotState;
            try {
                spotState = await blockchainService.getParkingSpot(chaincodeSpotId);
            } catch (err) {
                logger.warn(`Could not get spot state for release: ${err.message}`);
            }
            
            // Check if spot is actually occupied
            if (spotState && spotState.status !== 'OCCUPIED' && spotState.status !== 'OCCUPE') {
                return res.status(400).json({
                    success: false,
                    error: `La place ${spotId} n'est pas occupée (status: ${spotState.status})`
                });
            }
            
            // Get the actual occupant userId from blockchain
            let actualUserId = userId;
            if (!actualUserId && spotState && spotState.currentOccupant) {
                actualUserId = spotState.currentOccupant.userId;
                logger.info(`Using blockchain occupant userId: ${actualUserId}`);
            }
            
            // Fallback to stored data
            if (!actualUserId) {
                if (!this.occupiedSpots) this.occupiedSpots = new Map();
                const occupant = this.occupiedSpots.get(spotId);
                actualUserId = occupant?.userId;
            }
            
            // Last fallback
            if (!actualUserId) {
                actualUserId = `USER_${Date.now()}`;
                logger.warn(`No userId found, using fallback: ${actualUserId}`);
            }
            
            const result = await blockchainService.liberateSpot(chaincodeSpotId, actualUserId);
            
            // Clear local state
            if (this.occupiedSpots) this.occupiedSpots.delete(spotId);
            
            // Emit WebSocket event
            websocketService.emitParkingEvent('liberated', {
                spotId,
                chaincodeSpotId,
                userId: actualUserId,
                cost: result.totalCost || 0,
                timestamp: new Date().toISOString()
            });
            
            logger.info(`Simple release: ${spotId} (${chaincodeSpotId}) by ${actualUserId}`);
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            logger.error('Error in simple release:', error);
            res.status(500).json({
                success: false,
                error: error.message || String(error)
            });
        }
    }
}

module.exports = new ParkingController();
