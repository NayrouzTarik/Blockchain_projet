'use strict';

const WebSocket = require('ws');
const logger = require('../utils/logger');
const blockchainService = require('./blockchain.service');
const config = require('../config');

class WebSocketService {
    constructor() {
        this.wss = null;
        this.clients = new Set();
    }

    initialize() {
        // Create standalone WebSocket server on its own port
        const port = config.wsPort || 3001;
        this.wss = new WebSocket.Server({ port });
        
        this.wss.on('connection', (ws, req) => {
            const clientId = Date.now().toString(36) + Math.random().toString(36).substr(2);
            ws.clientId = clientId;
            this.clients.add(ws);
            
            logger.info(`WebSocket client connected: ${clientId}`);
            
            // Send initial state
            this.sendToClient(ws, {
                type: 'connected',
                clientId,
                timestamp: new Date().toISOString()
            });
            
            ws.on('message', (message) => {
                this.handleMessage(ws, message);
            });
            
            ws.on('close', () => {
                this.clients.delete(ws);
                logger.info(`WebSocket client disconnected: ${clientId}`);
            });
            
            ws.on('error', (error) => {
                logger.error(`WebSocket error for client ${clientId}:`, error);
            });
        });
        
        // Subscribe to blockchain events
        this.subscribeToBlockchainEvents();
        
        logger.info('WebSocket server initialized');
    }

    subscribeToBlockchainEvents() {
        // Block events
        blockchainService.on('block', (blockData) => {
            this.broadcast({
                type: 'block.created',
                data: blockData,
                timestamp: new Date().toISOString()
            });
        });
        
        // Transaction events
        blockchainService.on('transaction', (txData) => {
            this.broadcast({
                type: 'transaction',
                data: txData,
                timestamp: new Date().toISOString()
            });
        });
        
        // Metrics updates
        blockchainService.on('metrics', (metricsData) => {
            this.broadcast({
                type: 'metrics.update',
                data: metricsData,
                timestamp: new Date().toISOString()
            });
        });
    }

    handleMessage(ws, message) {
        try {
            const data = JSON.parse(message);
            
            switch (data.type) {
                case 'subscribe':
                    ws.subscriptions = data.channels || ['all'];
                    this.sendToClient(ws, {
                        type: 'subscribed',
                        channels: ws.subscriptions
                    });
                    break;
                    
                case 'ping':
                    this.sendToClient(ws, { type: 'pong' });
                    break;
                    
                case 'getMetrics':
                    this.sendToClient(ws, {
                        type: 'metrics',
                        data: blockchainService.getMetrics()
                    });
                    break;
                    
                default:
                    logger.warn(`Unknown WebSocket message type: ${data.type}`);
            }
        } catch (error) {
            logger.error('Error handling WebSocket message:', error);
        }
    }

    sendToClient(ws, data) {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(data));
        }
    }

    broadcast(data) {
        const message = JSON.stringify(data);
        this.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        });
    }

    // Emit specific events for parking/charging
    emitParkingEvent(eventType, data) {
        this.broadcast({
            type: `parking.${eventType}`,
            data,
            timestamp: new Date().toISOString()
        });
    }

    emitChargingEvent(eventType, data) {
        this.broadcast({
            type: `charging.${eventType}`,
            data,
            timestamp: new Date().toISOString()
        });
    }

    emitSimulatorEvent(eventType, data) {
        this.broadcast({
            type: `simulator.${eventType}`,
            data,
            timestamp: new Date().toISOString()
        });
    }

    getConnectedClients() {
        return this.clients.size;
    }

    // Alias for compatibility
    getClientCount() {
        return this.clients.size;
    }

    close() {
        // Close all client connections
        for (const client of this.clients) {
            try {
                client.close(1000, 'Server shutting down');
            } catch (error) {
                // Ignore errors during close
            }
        }
        this.clients.clear();

        // Close the WebSocket server
        if (this.wss) {
            this.wss.close(() => {
                logger.info('WebSocket server closed');
            });
        }
    }
}

const websocketService = new WebSocketService();
module.exports = websocketService;
