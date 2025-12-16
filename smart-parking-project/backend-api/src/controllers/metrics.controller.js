'use strict';

const blockchainService = require('../services/blockchain.service');
const websocketService = require('../services/websocket.service');
const logger = require('../utils/logger');

class MetricsController {
    /**
     * GET /api/metrics
     * Get all current metrics
     */
    async getAllMetrics(req, res) {
        try {
            const metrics = blockchainService.getMetrics();
            
            res.json({
                success: true,
                data: {
                    blockchain: metrics,
                    websocket: {
                        connectedClients: websocketService.getClientCount()
                    },
                    timestamp: new Date().toISOString()
                }
            });
        } catch (error) {
            logger.error('Error getting metrics:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/metrics/tps
     * Get TPS (Transactions Per Second) metrics
     */
    async getTPS(req, res) {
        try {
            const metrics = blockchainService.getMetrics();
            
            res.json({
                success: true,
                data: {
                    currentTPS: metrics.tps,
                    totalTransactions: metrics.totalTransactions,
                    successfulTransactions: metrics.successfulTransactions,
                    failedTransactions: metrics.failedTransactions,
                    uptime: metrics.uptime
                }
            });
        } catch (error) {
            logger.error('Error getting TPS:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/metrics/latency
     * Get latency metrics
     */
    async getLatency(req, res) {
        try {
            const metrics = blockchainService.getMetrics();
            
            res.json({
                success: true,
                data: {
                    averageLatency: metrics.averageLatency,
                    minLatency: metrics.minLatency,
                    maxLatency: metrics.maxLatency,
                    p50Latency: metrics.p50Latency,
                    p95Latency: metrics.p95Latency,
                    p99Latency: metrics.p99Latency,
                    latencyUnit: 'ms'
                }
            });
        } catch (error) {
            logger.error('Error getting latency:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/metrics/throughput
     * Get throughput metrics
     */
    async getThroughput(req, res) {
        try {
            const metrics = blockchainService.getMetrics();
            const uptime = metrics.uptime || 1;
            
            res.json({
                success: true,
                data: {
                    transactionsPerSecond: metrics.tps,
                    transactionsPerMinute: metrics.tps * 60,
                    totalTransactions: metrics.totalTransactions,
                    successRate: metrics.totalTransactions > 0 
                        ? ((metrics.successfulTransactions / metrics.totalTransactions) * 100).toFixed(2) + '%'
                        : '0%',
                    averageTransactionsPerSecond: (metrics.totalTransactions / uptime).toFixed(4)
                }
            });
        } catch (error) {
            logger.error('Error getting throughput:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/metrics/blocks
     * Get block-related metrics
     */
    async getBlockMetrics(req, res) {
        try {
            const metrics = blockchainService.getMetrics();
            
            res.json({
                success: true,
                data: {
                    blocksProcessed: metrics.blocksProcessed || 0,
                    averageBlockTime: metrics.averageBlockTime || 0,
                    lastBlockTime: metrics.lastBlockTime || null,
                    averageTransactionsPerBlock: metrics.averageTransactionsPerBlock || 0
                }
            });
        } catch (error) {
            logger.error('Error getting block metrics:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/metrics/history
     * Get historical metrics (if available)
     */
    async getHistory(req, res) {
        try {
            const { period = '1h', interval = '1m' } = req.query;
            
            // For now, return current metrics with timestamp
            // In production, this would query a time-series database
            const metrics = blockchainService.getMetrics();
            
            res.json({
                success: true,
                data: {
                    period,
                    interval,
                    dataPoints: [
                        {
                            timestamp: new Date().toISOString(),
                            tps: metrics.tps,
                            latency: metrics.averageLatency,
                            transactions: metrics.totalTransactions
                        }
                    ],
                    note: 'Historical data requires time-series database integration'
                }
            });
        } catch (error) {
            logger.error('Error getting metrics history:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/metrics/prometheus
     * Prometheus-compatible metrics endpoint
     */
    async getPrometheusMetrics(req, res) {
        try {
            const metrics = blockchainService.getMetrics();
            
            const prometheusFormat = `
# HELP smart_parking_tps Current transactions per second
# TYPE smart_parking_tps gauge
smart_parking_tps ${metrics.tps || 0}

# HELP smart_parking_total_transactions Total number of transactions
# TYPE smart_parking_total_transactions counter
smart_parking_total_transactions ${metrics.totalTransactions || 0}

# HELP smart_parking_successful_transactions Total successful transactions
# TYPE smart_parking_successful_transactions counter
smart_parking_successful_transactions ${metrics.successfulTransactions || 0}

# HELP smart_parking_failed_transactions Total failed transactions
# TYPE smart_parking_failed_transactions counter
smart_parking_failed_transactions ${metrics.failedTransactions || 0}

# HELP smart_parking_latency_avg Average transaction latency in ms
# TYPE smart_parking_latency_avg gauge
smart_parking_latency_avg ${metrics.averageLatency || 0}

# HELP smart_parking_latency_p50 50th percentile latency in ms
# TYPE smart_parking_latency_p50 gauge
smart_parking_latency_p50 ${metrics.p50Latency || 0}

# HELP smart_parking_latency_p95 95th percentile latency in ms
# TYPE smart_parking_latency_p95 gauge
smart_parking_latency_p95 ${metrics.p95Latency || 0}

# HELP smart_parking_latency_p99 99th percentile latency in ms
# TYPE smart_parking_latency_p99 gauge
smart_parking_latency_p99 ${metrics.p99Latency || 0}

# HELP smart_parking_websocket_clients Connected WebSocket clients
# TYPE smart_parking_websocket_clients gauge
smart_parking_websocket_clients ${websocketService.getClientCount()}
`.trim();
            
            res.set('Content-Type', 'text/plain; charset=utf-8');
            res.send(prometheusFormat);
        } catch (error) {
            logger.error('Error getting Prometheus metrics:', error);
            res.status(500).send('# Error generating metrics');
        }
    }

    /**
     * POST /api/metrics/reset
     * Reset all metrics
     */
    async resetMetrics(req, res) {
        try {
            blockchainService.resetMetrics();
            
            // Broadcast metrics reset
            websocketService.broadcast({
                type: 'metrics.reset',
                timestamp: new Date().toISOString()
            });
            
            res.json({
                success: true,
                message: 'Metrics reset successfully'
            });
        } catch (error) {
            logger.error('Error resetting metrics:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }

    /**
     * GET /api/metrics/summary
     * Get a summary of all key metrics for dashboard
     */
    async getSummary(req, res) {
        try {
            const metrics = blockchainService.getMetrics();
            
            res.json({
                success: true,
                data: {
                    performance: {
                        tps: metrics.tps,
                        averageLatency: metrics.averageLatency,
                        p95Latency: metrics.p95Latency
                    },
                    transactions: {
                        total: metrics.totalTransactions,
                        successful: metrics.successfulTransactions,
                        failed: metrics.failedTransactions,
                        successRate: metrics.totalTransactions > 0
                            ? ((metrics.successfulTransactions / metrics.totalTransactions) * 100).toFixed(2)
                            : 0
                    },
                    connection: {
                        websocketClients: websocketService.getClientCount(),
                        isConnected: blockchainService.isConnected()
                    },
                    uptime: metrics.uptime,
                    timestamp: new Date().toISOString()
                }
            });
        } catch (error) {
            logger.error('Error getting metrics summary:', error);
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

module.exports = new MetricsController();
