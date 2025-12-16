'use strict';

const logger = require('../utils/logger');

/**
 * Simple in-memory rate limiter
 * For production, use Redis-based rate limiting
 */
class RateLimiter {
    constructor(options = {}) {
        this.windowMs = options.windowMs || 60000; // 1 minute
        this.maxRequests = options.maxRequests || 100;
        this.requests = new Map();
        
        // Clean up old entries every minute
        setInterval(() => this.cleanup(), 60000);
    }

    cleanup() {
        const now = Date.now();
        for (const [key, data] of this.requests.entries()) {
            if (now - data.startTime > this.windowMs) {
                this.requests.delete(key);
            }
        }
    }

    isRateLimited(key) {
        const now = Date.now();
        const data = this.requests.get(key);

        if (!data) {
            this.requests.set(key, {
                count: 1,
                startTime: now
            });
            return false;
        }

        // Reset window if expired
        if (now - data.startTime > this.windowMs) {
            this.requests.set(key, {
                count: 1,
                startTime: now
            });
            return false;
        }

        // Increment and check
        data.count++;
        
        if (data.count > this.maxRequests) {
            return true;
        }

        return false;
    }

    getRemaining(key) {
        const data = this.requests.get(key);
        if (!data) return this.maxRequests;
        return Math.max(0, this.maxRequests - data.count);
    }

    getResetTime(key) {
        const data = this.requests.get(key);
        if (!data) return Date.now() + this.windowMs;
        return data.startTime + this.windowMs;
    }
}

// Create instances for different endpoints
const generalLimiter = new RateLimiter({
    windowMs: 60000,
    maxRequests: 100
});

const transactionLimiter = new RateLimiter({
    windowMs: 60000,
    maxRequests: 50  // More restrictive for blockchain transactions
});

const burstLimiter = new RateLimiter({
    windowMs: 60000,
    maxRequests: 10  // Very restrictive for burst operations
});

/**
 * General rate limiting middleware
 */
const rateLimitMiddleware = (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    
    if (generalLimiter.isRateLimited(key)) {
        logger.warn('Rate limit exceeded:', { ip: key, path: req.path });
        
        return res.status(429).json({
            success: false,
            error: {
                message: 'Too many requests, please try again later',
                code: 'RATE_LIMIT_EXCEEDED',
                retryAfter: Math.ceil((generalLimiter.getResetTime(key) - Date.now()) / 1000)
            }
        });
    }

    // Add rate limit headers
    res.set({
        'X-RateLimit-Limit': generalLimiter.maxRequests,
        'X-RateLimit-Remaining': generalLimiter.getRemaining(key),
        'X-RateLimit-Reset': generalLimiter.getResetTime(key)
    });

    next();
};

/**
 * Transaction rate limiting middleware (more restrictive)
 */
const transactionRateLimitMiddleware = (req, res, next) => {
    const key = `tx:${req.ip || req.connection.remoteAddress}`;
    
    if (transactionLimiter.isRateLimited(key)) {
        logger.warn('Transaction rate limit exceeded:', { ip: key, path: req.path });
        
        return res.status(429).json({
            success: false,
            error: {
                message: 'Too many transactions, please try again later',
                code: 'TRANSACTION_RATE_LIMIT_EXCEEDED',
                retryAfter: Math.ceil((transactionLimiter.getResetTime(key) - Date.now()) / 1000)
            }
        });
    }

    next();
};

/**
 * Burst operation rate limiting middleware (very restrictive)
 */
const burstRateLimitMiddleware = (req, res, next) => {
    const key = `burst:${req.ip || req.connection.remoteAddress}`;
    
    if (burstLimiter.isRateLimited(key)) {
        logger.warn('Burst rate limit exceeded:', { ip: key, path: req.path });
        
        return res.status(429).json({
            success: false,
            error: {
                message: 'Too many burst operations, please try again later',
                code: 'BURST_RATE_LIMIT_EXCEEDED',
                retryAfter: Math.ceil((burstLimiter.getResetTime(key) - Date.now()) / 1000)
            }
        });
    }

    next();
};

module.exports = {
    rateLimitMiddleware,
    transactionRateLimitMiddleware,
    burstRateLimitMiddleware,
    RateLimiter
};
