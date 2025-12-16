'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config');
const logger = require('./utils/logger');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middleware/error.middleware');
const { rateLimitMiddleware } = require('./middleware/ratelimit.middleware');
const { requestLogger, requestId, responseTime, securityHeaders } = require('./middleware/common.middleware');

// Create Express app
const app = express();

// Trust proxy (for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
    contentSecurityPolicy: false // Disable for API
}));
app.use(cors(config.cors));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Custom middleware
app.use(requestId);
app.use(responseTime);
app.use(securityHeaders);
app.use(requestLogger);
app.use(rateLimitMiddleware);

// Ignore Vite HMR socket.io requests (avoid log spam)
app.use('/socket.io', (req, res) => {
    res.status(404).end();
});

// API routes
app.use('/api', routes);

// Root route
app.get('/', (req, res) => {
    res.json({
        name: 'Smart Parking & EV Charging Backend',
        version: '1.0.0',
        description: 'Hyperledger Fabric-based smart parking system with performance experimentation',
        api: '/api',
        health: '/api/health',
        documentation: '/api/docs'
    });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Handle uncaught errors
process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

module.exports = app;
