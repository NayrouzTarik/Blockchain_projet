'use strict';

const logger = require('../utils/logger');

/**
 * Request logging middleware
 */
const requestLogger = (req, res, next) => {
    const start = Date.now();

    // Log request
    logger.info('Incoming request', {
        method: req.method,
        path: req.path,
        query: req.query,
        ip: req.ip || req.connection.remoteAddress
    });

    // Capture response
    res.on('finish', () => {
        const duration = Date.now() - start;
        const level = res.statusCode >= 400 ? 'warn' : 'info';
        
        logger[level]('Request completed', {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration: `${duration}ms`
        });
    });

    next();
};

/**
 * CORS middleware
 */
const corsMiddleware = (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Expose-Headers', 'X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset');

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }

    next();
};

/**
 * Security headers middleware
 */
const securityHeaders = (req, res, next) => {
    res.header('X-Content-Type-Options', 'nosniff');
    res.header('X-Frame-Options', 'DENY');
    res.header('X-XSS-Protection', '1; mode=block');
    res.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    
    next();
};

/**
 * Request ID middleware for tracing
 */
const requestId = (req, res, next) => {
    const id = req.headers['x-request-id'] || generateRequestId();
    req.requestId = id;
    res.header('X-Request-ID', id);
    next();
};

function generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Response time header middleware
 */
const responseTime = (req, res, next) => {
    const start = process.hrtime();

    // Set header before response is sent
    const originalSend = res.send;
    res.send = function(body) {
        const [seconds, nanoseconds] = process.hrtime(start);
        const duration = (seconds * 1000 + nanoseconds / 1e6).toFixed(3);
        
        // Only set header if response hasn't been sent yet
        if (!res.headersSent) {
            res.setHeader('X-Response-Time', `${duration}ms`);
        }
        
        return originalSend.call(this, body);
    };

    next();
};

module.exports = {
    requestLogger,
    corsMiddleware,
    securityHeaders,
    requestId,
    responseTime
};
