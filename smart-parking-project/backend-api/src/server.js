'use strict';

const http = require('http');
const app = require('./app');
const config = require('./config');
const logger = require('./utils/logger');
const blockchainService = require('./services/blockchain.service');
const websocketService = require('./services/websocket.service');

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket on separate port
websocketService.initialize();

// Start server
async function startServer() {
    try {
        logger.info('Starting Smart Parking Backend Server...');
        logger.info(`Environment: ${config.nodeEnv}`);

        // Connect to blockchain network
        logger.info('Connecting to Hyperledger Fabric network...');
        await blockchainService.connect();
        logger.info('✅ Connected to blockchain network');

        // Start HTTP server
        server.listen(config.port, () => {
            logger.info(`✅ HTTP Server running on port ${config.port}`);
            logger.info(`✅ WebSocket Server running on port ${config.wsPort}`);
            logger.info('');
            logger.info('📊 API Endpoints:');
            logger.info(`   - API Root:     http://localhost:${config.port}/api`);
            logger.info(`   - Health:       http://localhost:${config.port}/api/health`);
            logger.info(`   - Parking:      http://localhost:${config.port}/api/parking`);
            logger.info(`   - Charging:     http://localhost:${config.port}/api/charging`);
            logger.info(`   - Experiments:  http://localhost:${config.port}/api/experiments`);
            logger.info(`   - Metrics:      http://localhost:${config.port}/api/metrics`);
            logger.info(`   - Prometheus:   http://localhost:${config.port}/api/metrics/prometheus`);
            logger.info(`   - Simulator:    http://localhost:${config.port}/api/simulator`);
            logger.info('');
            logger.info(`🔌 WebSocket:      ws://localhost:${config.wsPort}`);
            logger.info('');
            logger.info('Server is ready to accept connections!');
        });

        // Start broadcasting metrics periodically
        startMetricsBroadcast();

    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Broadcast metrics every second
function startMetricsBroadcast() {
    setInterval(() => {
        const metrics = blockchainService.getMetrics();
        websocketService.broadcast({
            type: 'metrics.update',
            data: metrics,
            timestamp: new Date().toISOString()
        });
    }, 1000);
}

// Graceful shutdown
async function shutdown(signal) {
    logger.info(`\n${signal} received. Starting graceful shutdown...`);

    // Stop accepting new connections
    server.close(async () => {
        logger.info('HTTP server closed');

        try {
            // Disconnect from blockchain
            await blockchainService.disconnect();
            logger.info('Disconnected from blockchain network');

            // Close WebSocket connections
            websocketService.close();
            logger.info('WebSocket server closed');

            logger.info('Graceful shutdown completed');
            process.exit(0);
        } catch (error) {
            logger.error('Error during shutdown:', error);
            process.exit(1);
        }
    });

    // Force shutdown after 30 seconds
    setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
    }, 30000);
}

// Handle shutdown signals
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Start the server
startServer();

module.exports = server;
