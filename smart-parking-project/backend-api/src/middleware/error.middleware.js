'use strict';

const logger = require('../utils/logger');

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
    // Log the error
    logger.error('Unhandled error:', {
        message: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        body: req.body
    });

    // Determine status code
    const statusCode = err.statusCode || err.status || 500;

    // Build error response
    const errorResponse = {
        success: false,
        error: {
            message: err.message || 'Internal Server Error',
            code: err.code || 'INTERNAL_ERROR'
        }
    };

    // Add stack trace in development
    if (process.env.NODE_ENV === 'development') {
        errorResponse.error.stack = err.stack;
    }

    // Specific error handling
    if (err.name === 'ValidationError') {
        errorResponse.error.code = 'VALIDATION_ERROR';
        res.status(400).json(errorResponse);
        return;
    }

    if (err.name === 'CastError') {
        errorResponse.error.message = 'Invalid ID format';
        errorResponse.error.code = 'INVALID_ID';
        res.status(400).json(errorResponse);
        return;
    }

    if (err.message && err.message.includes('ENDORSEMENT')) {
        errorResponse.error.code = 'BLOCKCHAIN_ENDORSEMENT_ERROR';
        errorResponse.error.message = 'Transaction endorsement failed - check endorsement policy';
        res.status(503).json(errorResponse);
        return;
    }

    if (err.message && err.message.includes('connect')) {
        errorResponse.error.code = 'CONNECTION_ERROR';
        errorResponse.error.message = 'Failed to connect to blockchain network';
        res.status(503).json(errorResponse);
        return;
    }

    res.status(statusCode).json(errorResponse);
};

/**
 * 404 Not Found handler
 */
const notFoundHandler = (req, res) => {
    logger.warn('Route not found:', {
        path: req.path,
        method: req.method
    });

    res.status(404).json({
        success: false,
        error: {
            message: `Route ${req.method} ${req.path} not found`,
            code: 'NOT_FOUND'
        }
    });
};

/**
 * Async handler wrapper to catch errors in async routes
 */
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
    errorHandler,
    notFoundHandler,
    asyncHandler
};
