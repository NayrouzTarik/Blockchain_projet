'use strict';

const { Contract } = require('fabric-contract-api');

class ParkingContract extends Contract {

    // Helper to get deterministic timestamp from transaction
    _getTxTimestamp(ctx) {
        const timestamp = ctx.stub.getTxTimestamp();
        const millis = (timestamp.seconds.low * 1000) + Math.floor(timestamp.nanos / 1000000);
        return new Date(millis).toISOString();
    }

    // Helper to generate deterministic "random" offset based on index
    _getLocationOffset(zone, index) {
        // Use zone char code and index to create deterministic offset
        const seed = zone.charCodeAt(0) * 100 + index;
        return ((seed % 100) / 10000) - 0.005; // Returns -0.005 to +0.005
    }

    async initLedger(ctx) {
        console.info('============= START : Initialize Ledger ===========');

        // Get deterministic timestamp from transaction
        const txTimestamp = this._getTxTimestamp(ctx);

        const parkingSpots = [];

        // Zone A - City Center (25 spots) - Premium area
        // First 10 spots in each zone are EV charging spots
        for (let i = 1; i <= 25; i++) {
            const isEV = i <= 10; // Places 1-10 are EV spots
            parkingSpots.push({
                spotId: `SPOT_A_${i}`,
                zone: 'A',
                status: 'AVAILABLE',
                isEV: isEV,
                spotType: isEV ? 'EV_CHARGING' : 'STANDARD',
                location: {
                    latitude: 35.7595 + this._getLocationOffset('A', i),
                    longitude: -5.8340 + this._getLocationOffset('A', i + 25),
                    address: `Centre Ville, Tangier - Spot A${i}`
                },
                basePrice: isEV ? 20.0 : 15.0, // EV spots cost more
                currentPrice: isEV ? 20.0 : 15.0,
                priceMultiplier: 1.0,
                evPenaltyMultiplier: 3.0, // Penalty for non-EV on EV spot
                features: isEV ? ['ev_charging', 'covered', 'security_camera'] : ['covered', 'security_camera'],
                currentReservation: null,
                currentOccupant: null,
                malGareReport: null,
                evViolation: null, // Track if non-EV parked on EV spot
                history: [],
                createdAt: txTimestamp,
                updatedAt: txTimestamp
            });
        }

        // Zone B - Port Area (25 spots)
        for (let i = 1; i <= 25; i++) {
            const isEV = i <= 10;
            parkingSpots.push({
                spotId: `SPOT_B_${i}`,
                zone: 'B',
                status: 'AVAILABLE',
                isEV: isEV,
                spotType: isEV ? 'EV_CHARGING' : 'STANDARD',
                location: {
                    latitude: 35.7725 + this._getLocationOffset('B', i),
                    longitude: -5.8115 + this._getLocationOffset('B', i + 25),
                    address: `Port de Tanger, Tangier - Spot B${i}`
                },
                basePrice: isEV ? 15.0 : 10.0,
                currentPrice: isEV ? 15.0 : 10.0,
                priceMultiplier: 1.0,
                evPenaltyMultiplier: 3.0,
                features: isEV ? ['ev_charging', 'outdoor', 'security_camera'] : ['outdoor', 'security_camera'],
                currentReservation: null,
                currentOccupant: null,
                malGareReport: null,
                evViolation: null,
                history: [],
                createdAt: txTimestamp,
                updatedAt: txTimestamp
            });
        }

        // Zone C - University Area (25 spots)
        for (let i = 1; i <= 25; i++) {
            const isEV = i <= 10;
            parkingSpots.push({
                spotId: `SPOT_C_${i}`,
                zone: 'C',
                status: 'AVAILABLE',
                isEV: isEV,
                spotType: isEV ? 'EV_CHARGING' : 'STANDARD',
                location: {
                    latitude: 35.7545 + this._getLocationOffset('C', i),
                    longitude: -5.8480 + this._getLocationOffset('C', i + 25),
                    address: `Quartier Universitaire, Tangier - Spot C${i}`
                },
                basePrice: isEV ? 12.0 : 8.0,
                currentPrice: isEV ? 12.0 : 8.0,
                priceMultiplier: 1.0,
                evPenaltyMultiplier: 3.0,
                features: isEV ? ['ev_charging', 'outdoor'] : ['outdoor'],
                currentReservation: null,
                currentOccupant: null,
                malGareReport: null,
                evViolation: null,
                history: [],
                createdAt: txTimestamp,
                updatedAt: txTimestamp
            });
        }

        // Zone D - Industrial Area (25 spots)
        for (let i = 1; i <= 25; i++) {
            const isEV = i <= 10;
            parkingSpots.push({
                spotId: `SPOT_D_${i}`,
                zone: 'D',
                status: 'AVAILABLE',
                isEV: isEV,
                spotType: isEV ? 'EV_CHARGING' : 'STANDARD',
                location: {
                    latitude: 35.7395 + this._getLocationOffset('D', i),
                    longitude: -5.8620 + this._getLocationOffset('D', i + 25),
                    address: `Zone Industrielle, Tangier - Spot D${i}`
                },
                basePrice: isEV ? 8.0 : 5.0,
                currentPrice: isEV ? 8.0 : 5.0,
                priceMultiplier: 1.0,
                evPenaltyMultiplier: 3.0,
                features: isEV ? ['ev_charging', 'outdoor', 'large_vehicle_ok'] : ['outdoor', 'large_vehicle_ok'],
                currentReservation: null,
                currentOccupant: null,
                malGareReport: null,
                evViolation: null,
                history: [],
                createdAt: txTimestamp,
                updatedAt: txTimestamp
            });
        }

        // Store all spots sequentially with proper await
        for (let i = 0; i < parkingSpots.length; i++) {
            const spot = parkingSpots[i];
            await ctx.stub.putState(spot.spotId, Buffer.from(JSON.stringify(spot)));
            console.info(`Added spot ${spot.spotId} to ledger`);
        }

        // Create zone statistics - use deterministic timestamp!
        const zoneStats = {
            docType: 'zoneStats',
            zones: {
                A: { total: 25, available: 25, occupied: 0, reserved: 0, revenue: 0 },
                B: { total: 25, available: 25, occupied: 0, reserved: 0, revenue: 0 },
                C: { total: 25, available: 25, occupied: 0, reserved: 0, revenue: 0 },
                D: { total: 25, available: 25, occupied: 0, reserved: 0, revenue: 0 }
            },
            lastUpdated: txTimestamp  // Use deterministic transaction timestamp
        };
        await ctx.stub.putState('ZONE_STATS', Buffer.from(JSON.stringify(zoneStats)));
        console.info('Zone statistics created');

        console.info('============= END : Initialize Ledger ===========');
        return JSON.stringify({
            message: '100 parking spots initialized across 4 zones in Tangier',
            totalSpots: parkingSpots.length,
            zones: { A: 25, B: 25, C: 25, D: 25 }
        });
    }

    async reserveSpot(ctx, userId, spotId, durationMinutes, paymentMethod) {
        console.info(`============= Reserving spot ${spotId} for user ${userId} =============`);

        const spotBuffer = await ctx.stub.getState(spotId);
        if (!spotBuffer || spotBuffer.length === 0) {
            throw new Error(`Parking spot ${spotId} does not exist`);
        }

        const spot = JSON.parse(spotBuffer.toString());

        if (spot.status !== 'AVAILABLE') {
            throw new Error(`Spot ${spotId} is not available. Current status: ${spot.status}`);
        }

        // Use deterministic timestamp from transaction
        const txTimestamp = this._getTxTimestamp(ctx);
        const txTime = new Date(txTimestamp);
        const txId = ctx.stub.getTxID();

        const reservationId = `RES_${spotId}_${txId.substring(0, 8)}`;
        const expiresAt = new Date(txTime.getTime() + 15 * 60 * 1000);

        const reservation = {
            reservationId,
            userId,
            spotId,
            requestedDuration: parseInt(durationMinutes),
            paymentMethod,
            status: 'ACTIVE',
            createdAt: txTimestamp,
            expiresAt: expiresAt.toISOString(),
            estimatedCost: spot.currentPrice * (parseInt(durationMinutes) / 60)
        };

        spot.status = 'RESERVED';
        spot.currentReservation = reservation;
        spot.updatedAt = txTimestamp;

        spot.history.push({
            action: 'RESERVED',
            userId,
            timestamp: txTimestamp,
            details: { reservationId, duration: durationMinutes }
        });

        await ctx.stub.putState(spotId, Buffer.from(JSON.stringify(spot)));
        await ctx.stub.putState(reservationId, Buffer.from(JSON.stringify(reservation)));

        // NOTE: Zone stats are now calculated on-demand to avoid MVCC conflicts
        // await this._updateZoneStats(ctx, spot.zone, 'reserved');

        ctx.stub.setEvent('ReservationCreated', Buffer.from(JSON.stringify({
            reservationId,
            spotId,
            userId,
            zone: spot.zone,
            timestamp: txTimestamp
        })));

        console.info(`Spot ${spotId} reserved successfully`);
        return JSON.stringify(reservation);
    }

    // vehicleInfo: JSON string with {vehicleId, vehicleType} - vehicleType: 'EV' or 'NORMAL'
    // If vehicleInfo is a plain string (just vehicleId), vehicleType defaults to 'NORMAL'
    async occupySpot(ctx, reservationId, vehicleInfo) {
        // Parse vehicleInfo - can be JSON or plain string
        let vehicleId, vehicleType;
        try {
            const parsed = JSON.parse(vehicleInfo);
            vehicleId = parsed.vehicleId || parsed;
            vehicleType = parsed.vehicleType || 'NORMAL';
        } catch (e) {
            // Not JSON, treat as plain vehicleId
            vehicleId = vehicleInfo;
            vehicleType = 'NORMAL';
        }

        console.info(`============= Occupying spot for reservation ${reservationId} with ${vehicleType} vehicle =============`);

        const resBuffer = await ctx.stub.getState(reservationId);
        if (!resBuffer || resBuffer.length === 0) {
            throw new Error(`Reservation ${reservationId} does not exist`);
        }

        const reservation = JSON.parse(resBuffer.toString());

        if (reservation.status !== 'ACTIVE') {
            throw new Error(`Reservation ${reservationId} is not active`);
        }

        // Use deterministic timestamp from transaction
        const txTimestamp = this._getTxTimestamp(ctx);
        const txTime = new Date(txTimestamp);
        const expiresAt = new Date(reservation.expiresAt);
        if (txTime > expiresAt) {
            reservation.status = 'EXPIRED';
            await ctx.stub.putState(reservationId, Buffer.from(JSON.stringify(reservation)));

            const spot = await this._getSpot(ctx, reservation.spotId);
            spot.status = 'AVAILABLE';
            spot.currentReservation = null;
            await ctx.stub.putState(reservation.spotId, Buffer.from(JSON.stringify(spot)));

            throw new Error(`Reservation ${reservationId} has expired`);
        }

        const spot = await this._getSpot(ctx, reservation.spotId);

        // Check for EV violation: NORMAL vehicle on EV spot
        const isEVViolation = spot.isEV && vehicleType.toUpperCase() !== 'EV';
        let priceMultiplier = 1.0;

        if (isEVViolation) {
            // Apply EV penalty (x3 like mal garé)
            priceMultiplier = spot.evPenaltyMultiplier || 3.0;
            spot.evViolation = {
                vehicleId,
                vehicleType,
                reportedAt: txTimestamp,
                penaltyMultiplier: priceMultiplier,
                reason: 'Véhicule non-EV sur place EV - Pénalité x3'
            };
            spot.priceMultiplier = priceMultiplier;
            spot.currentPrice = spot.basePrice * priceMultiplier;
            console.info(`EV VIOLATION: ${vehicleType} vehicle ${vehicleId} on EV spot ${spot.spotId}. Penalty x${priceMultiplier}`);
        }

        const txId = ctx.stub.getTxID();
        const sessionId = `SESSION_${reservation.spotId}_${txId.substring(0, 8)}`;
        const session = {
            sessionId,
            userId: reservation.userId,
            vehicleId,
            vehicleType: vehicleType.toUpperCase(),
            spotId: reservation.spotId,
            spotType: spot.spotType || (spot.isEV ? 'EV_CHARGING' : 'STANDARD'),
            isEV: spot.isEV || false,
            reservationId,
            startTime: txTimestamp,
            endTime: null,
            durationMinutes: 0,
            pricePerHour: spot.currentPrice,
            basePrice: spot.basePrice,
            priceMultiplier: priceMultiplier,
            evViolation: isEVViolation,
            evViolationPenalty: isEVViolation ? priceMultiplier : 0,
            totalCost: 0,
            status: 'ACTIVE',
            paymentMethod: reservation.paymentMethod
        };

        spot.status = 'OCCUPIED';
        spot.currentOccupant = {
            userId: reservation.userId,
            vehicleId,
            vehicleType: vehicleType.toUpperCase(),
            sessionId,
            startTime: txTimestamp
        };
        spot.currentReservation = null;
        spot.updatedAt = txTimestamp;
        spot.history.push({
            action: 'OCCUPIED',
            userId: reservation.userId,
            vehicleId,
            vehicleType: vehicleType.toUpperCase(),
            timestamp: txTimestamp,
            details: { sessionId, evViolation: isEVViolation, priceMultiplier }
        });

        reservation.status = 'FULFILLED';

        await ctx.stub.putState(reservation.spotId, Buffer.from(JSON.stringify(spot)));
        await ctx.stub.putState(reservationId, Buffer.from(JSON.stringify(reservation)));
        await ctx.stub.putState(sessionId, Buffer.from(JSON.stringify(session)));

        // NOTE: Zone stats are now calculated on-demand to avoid MVCC conflicts
        // await this._updateZoneStats(ctx, spot.zone, 'occupied');

        ctx.stub.setEvent('SpotOccupied', Buffer.from(JSON.stringify({
            sessionId,
            spotId: spot.spotId,
            spotType: spot.spotType,
            isEV: spot.isEV,
            userId: reservation.userId,
            vehicleId,
            vehicleType: vehicleType.toUpperCase(),
            evViolation: isEVViolation,
            priceMultiplier,
            pricePerHour: spot.currentPrice,
            timestamp: txTimestamp
        })));

        console.info(`Spot ${spot.spotId} occupied successfully${isEVViolation ? ' (EV VIOLATION - PENALTY x' + priceMultiplier + ')' : ''}`);
        return JSON.stringify(session);
    }

    async liberateSpot(ctx, spotId, userId) {
        console.info(`============= Liberating spot ${spotId} =============`);

        const spot = await this._getSpot(ctx, spotId);

        if (spot.status !== 'OCCUPIED') {
            throw new Error(`Spot ${spotId} is not occupied. Current status: ${spot.status}`);
        }

        if (!spot.currentOccupant || spot.currentOccupant.userId !== userId) {
            throw new Error(`User ${userId} is not the current occupant of spot ${spotId}`);
        }

        const sessionBuffer = await ctx.stub.getState(spot.currentOccupant.sessionId);
        if (!sessionBuffer || sessionBuffer.length === 0) {
            throw new Error(`Session ${spot.currentOccupant.sessionId} not found`);
        }

        const session = JSON.parse(sessionBuffer.toString());

        // Use deterministic timestamp from transaction
        const txTimestamp = this._getTxTimestamp(ctx);
        const txTime = new Date(txTimestamp);
        const startTime = new Date(session.startTime);
        const durationMs = txTime - startTime;
        const durationMinutes = Math.ceil(durationMs / 60000);
        const durationHours = durationMinutes / 60;

        // Calculate costs with all penalties
        const basePrice = spot.basePrice;
        const baseCost = basePrice * durationHours;

        // Calculate penalty values
        let malGarePenalty = 0;
        let evViolationPenalty = 0;

        // Mal Garé penalty: x3 total, so additional penalty = (3-1) * baseCost = 2 * baseCost
        if (spot.malGareReport) {
            malGarePenalty = baseCost * 2; // Pénalité x3 = coût base + (2 * coût base)
        }

        // EV Violation penalty: x3 total, so additional penalty = (3-1) * baseCost = 2 * baseCost
        if (spot.evViolation) {
            const evMultiplier = spot.evViolation.penaltyMultiplier || 3.0;
            evViolationPenalty = baseCost * (evMultiplier - 1);
        }

        // Total penalties and final cost
        const totalPenalties = malGarePenalty + evViolationPenalty;
        const totalCost = baseCost + totalPenalties;

        session.endTime = txTimestamp;
        session.durationMinutes = durationMinutes;
        session.durationHours = parseFloat(durationHours.toFixed(4));
        session.baseCost = parseFloat(baseCost.toFixed(2));
        session.totalCost = parseFloat(totalCost.toFixed(2));
        session.malGarePenalty = parseFloat(malGarePenalty.toFixed(2));
        session.evViolationPenalty = parseFloat(evViolationPenalty.toFixed(2));
        session.totalPenalties = parseFloat(totalPenalties.toFixed(2));
        session.status = 'COMPLETED';

        // Reset spot to available
        spot.status = 'AVAILABLE';
        spot.currentOccupant = null;
        spot.currentPrice = spot.basePrice;
        spot.priceMultiplier = 1.0;
        spot.malGareReport = null;
        spot.evViolation = null;
        spot.updatedAt = txTimestamp;
        spot.history.push({
            action: 'LIBERATED',
            userId,
            timestamp: txTimestamp,
            details: {
                sessionId: session.sessionId,
                durationMinutes,
                baseCost: parseFloat(baseCost.toFixed(2)),
                totalCost: parseFloat(totalCost.toFixed(2)),
                malGarePenalty: parseFloat(malGarePenalty.toFixed(2)),
                evViolationPenalty: parseFloat(evViolationPenalty.toFixed(2)),
                vehicleType: session.vehicleType,
                spotType: spot.spotType
            }
        });

        await ctx.stub.putState(spotId, Buffer.from(JSON.stringify(spot)));
        await ctx.stub.putState(session.sessionId, Buffer.from(JSON.stringify(session)));

        // NOTE: Zone stats are now calculated on-demand to avoid MVCC conflicts
        // await this._updateZoneStats(ctx, spot.zone, 'liberated', totalCost);

        ctx.stub.setEvent('SpotLiberated', Buffer.from(JSON.stringify({
            sessionId: session.sessionId,
            spotId,
            spotType: spot.spotType,
            userId,
            vehicleType: session.vehicleType,
            durationMinutes,
            baseCost: parseFloat(baseCost.toFixed(2)),
            totalCost: parseFloat(totalCost.toFixed(2)),
            malGarePenalty: parseFloat(malGarePenalty.toFixed(2)),
            evViolationPenalty: parseFloat(evViolationPenalty.toFixed(2)),
            totalPenalties: parseFloat(totalPenalties.toFixed(2)),
            timestamp: txTimestamp
        })));

        console.info(`Spot ${spotId} liberated. Cost: ${totalCost.toFixed(2)} MAD (penalties: ${totalPenalties.toFixed(2)} MAD)`);
        return JSON.stringify({
            session,
            receipt: {
                spotId,
                spotType: spot.spotType,
                zone: spot.zone,
                vehicleType: session.vehicleType,
                durationMinutes,
                durationText: `${durationMinutes} minutes`,
                basePrice: basePrice,
                pricePerHour: session.pricePerHour,
                baseCost: parseFloat(baseCost.toFixed(2)),
                malGarePenalty: parseFloat(malGarePenalty.toFixed(2)),
                evViolationPenalty: parseFloat(evViolationPenalty.toFixed(2)),
                totalPenalties: parseFloat(totalPenalties.toFixed(2)),
                totalCost: parseFloat(totalCost.toFixed(2)),
                currency: 'MAD',
                paymentMethod: session.paymentMethod
            }
        });
    }

    async markMalGare(ctx, spotId, reportedBy, vehicleId, photoUrl, description) {
        console.info(`============= Marking spot ${spotId} as mal garé =============`);

        const spot = await this._getSpot(ctx, spotId);

        if (spot.status !== 'OCCUPIED') {
            throw new Error(`Cannot report mal garé for spot ${spotId}. Status: ${spot.status}`);
        }

        // Use deterministic timestamp from transaction
        const txTimestamp = this._getTxTimestamp(ctx);
        const txId = ctx.stub.getTxID();
        const reportId = `MAL_GARE_${spotId}_${txId.substring(0, 8)}`;

        const malGareReport = {
            reportId,
            spotId,
            reportedBy,
            vehicleId,
            photoUrl,
            description,
            reportedAt: txTimestamp,
            status: 'ACTIVE'
        };

        spot.malGareReport = malGareReport;
        spot.priceMultiplier = 3.0;
        spot.currentPrice = spot.basePrice * 3.0;
        spot.updatedAt = txTimestamp;
        spot.history.push({
            action: 'MAL_GARE_REPORTED',
            reportedBy,
            timestamp: txTimestamp,
            details: { reportId, vehicleId, description }
        });

        await ctx.stub.putState(spotId, Buffer.from(JSON.stringify(spot)));
        await ctx.stub.putState(reportId, Buffer.from(JSON.stringify(malGareReport)));

        ctx.stub.setEvent('MalGareReported', Buffer.from(JSON.stringify({
            reportId,
            spotId,
            vehicleId,
            reportedBy,
            timestamp: txTimestamp
        })));

        console.info(`Mal garé report created for spot ${spotId}`);
        return JSON.stringify(malGareReport);
    }

    async queryAvailableSpots(ctx, zone, features) {
        console.info(`============= Querying available spots in zone ${zone} =============`);

        const queryString = {
            selector: {
                status: 'AVAILABLE'
            }
        };

        if (zone && zone !== 'ALL') {
            queryString.selector.zone = zone;
        }

        const iterator = await ctx.stub.getQueryResult(JSON.stringify(queryString));
        const spots = await this._getAllResults(iterator);

        let filteredSpots = spots;
        if (features && features.length > 0) {
            const featureArray = typeof features === 'string' ? features.split(',') : features;
            filteredSpots = spots.filter(spot =>
                featureArray.every(f => spot.features.includes(f.trim()))
            );
        }

        return JSON.stringify(filteredSpots);
    }

    async getSpot(ctx, spotId) {
        const spot = await this._getSpot(ctx, spotId);
        return JSON.stringify(spot);
    }

    async getUserHistory(ctx, userId) {
        console.info(`============= Getting history for user ${userId} =============`);

        const queryString = {
            selector: {
                userId: userId
            }
        };

        const iterator = await ctx.stub.getQueryResult(JSON.stringify(queryString));
        const history = await this._getAllResults(iterator);

        return JSON.stringify(history);
    }

    async getAllSpots(ctx) {
        console.info('============= Getting all spots =============');

        // Use range query with SPOT_ prefix (SPOT_ to SPOT_z covers all spots)
        const startKey = 'SPOT_';
        const endKey = 'SPOT_z';

        const iterator = await ctx.stub.getStateByRange(startKey, endKey);
        const allSpots = [];

        let result = await iterator.next();
        while (!result.done) {
            if (result.value && result.value.value) {
                try {
                    const strValue = result.value.value.toString('utf8');
                    if (strValue) {
                        const spot = JSON.parse(strValue);
                        // Only include parking spots (not other documents)
                        if (spot.spotId && spot.spotId.startsWith('SPOT_')) {
                            allSpots.push(spot);
                        }
                    }
                } catch (err) {
                    console.error('Error parsing spot:', err);
                }
            }
            result = await iterator.next();
        }
        await iterator.close();

        console.info(`Found ${allSpots.length} parking spots`);
        return JSON.stringify(allSpots);
    }

    async getZoneStats(ctx) {
        // Calculate stats on-demand from actual spot states to avoid MVCC conflicts
        console.info('============= Calculating Zone Stats On-Demand =============');

        const startKey = 'SPOT_';
        const endKey = 'SPOT_z';
        const iterator = await ctx.stub.getStateByRange(startKey, endKey);

        const stats = {
            zones: {
                A: { total: 0, available: 0, occupied: 0, reserved: 0, revenue: 0 },
                B: { total: 0, available: 0, occupied: 0, reserved: 0, revenue: 0 },
                C: { total: 0, available: 0, occupied: 0, reserved: 0, revenue: 0 },
                D: { total: 0, available: 0, occupied: 0, reserved: 0, revenue: 0 }
            },
            lastUpdated: this._getTxTimestamp(ctx)
        };

        let result = await iterator.next();
        while (!result.done) {
            if (result.value && result.value.value) {
                try {
                    const spot = JSON.parse(result.value.value.toString('utf8'));
                    if (spot.zone && stats.zones[spot.zone]) {
                        stats.zones[spot.zone].total++;
                        if (spot.status === 'AVAILABLE') {
                            stats.zones[spot.zone].available++;
                        } else if (spot.status === 'OCCUPIED') {
                            stats.zones[spot.zone].occupied++;
                        } else if (spot.status === 'RESERVED') {
                            stats.zones[spot.zone].reserved++;
                        }
                    }
                } catch (e) {
                    // Skip invalid entries
                }
            }
            result = await iterator.next();
        }
        await iterator.close();

        console.info('Zone stats calculated:', JSON.stringify(stats.zones));
        return JSON.stringify(stats);
    }

    async updateSpotPrice(ctx, spotId, newPrice, reason) {
        const spot = await this._getSpot(ctx, spotId);
        const txTimestamp = this._getTxTimestamp(ctx);

        const oldPrice = spot.currentPrice;
        spot.currentPrice = parseFloat(newPrice);
        spot.priceMultiplier = newPrice / spot.basePrice;
        spot.updatedAt = txTimestamp;
        spot.history.push({
            action: 'PRICE_UPDATED',
            timestamp: txTimestamp,
            details: { oldPrice, newPrice, reason }
        });

        await ctx.stub.putState(spotId, Buffer.from(JSON.stringify(spot)));
        return JSON.stringify({ message: 'Price updated', spot });
    }

    async _getSpot(ctx, spotId) {
        const buffer = await ctx.stub.getState(spotId);
        if (!buffer || buffer.length === 0) {
            throw new Error(`Spot ${spotId} does not exist`);
        }
        return JSON.parse(buffer.toString());
    }

    async _updateZoneStats(ctx, zone, action, revenue = 0) {
        const statsBuffer = await ctx.stub.getState('ZONE_STATS');
        if (!statsBuffer || statsBuffer.length === 0) {
            return;
        }

        const stats = JSON.parse(statsBuffer.toString());
        const txTimestamp = this._getTxTimestamp(ctx);

        if (action === 'reserved') {
            stats.zones[zone].available--;
            stats.zones[zone].reserved++;
        } else if (action === 'occupied') {
            stats.zones[zone].reserved--;
            stats.zones[zone].occupied++;
        } else if (action === 'liberated') {
            stats.zones[zone].occupied--;
            stats.zones[zone].available++;
            stats.zones[zone].revenue += revenue;
        }

        stats.lastUpdated = txTimestamp;
        await ctx.stub.putState('ZONE_STATS', Buffer.from(JSON.stringify(stats)));
    }

    async _getAllResults(iterator) {
        const allResults = [];
        let res = await iterator.next();

        while (!res.done) {
            if (res.value && res.value.value.toString()) {
                const obj = JSON.parse(res.value.value.toString());
                allResults.push(obj);
            }
            res = await iterator.next();
        }

        await iterator.close();
        return allResults;
    }
}

module.exports = ParkingContract;
