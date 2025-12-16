'use strict';

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const config = require('../config');

class ExperimentService {
    constructor() {
        this.experiments = [];
        this.currentExperiment = null;
        this.baselineMetrics = null;
    }

    /**
     * Get current blockchain configuration
     */
    async getCurrentConfig() {
        return {
            batchTimeout: '2s',
            maxMessageCount: 10,
            absoluteMaxBytes: '10 MB',
            preferredMaxBytes: '2 MB',
            // These would be read from actual configtx in production
            description: 'Current blockchain configuration'
        };
    }

    /**
     * Modify blockchain parameters
     * Note: In a real setup, this would modify configtx.yaml and update the channel
     * For experimentation, we simulate the effect
     */
    async modifyBlockchainConfig(params) {
        const { batchTimeout, maxMessageCount, absoluteMaxBytes } = params;
        
        logger.info('Modifying blockchain configuration:', params);
        
        // In production, this would:
        // 1. Generate new config block
        // 2. Sign with all orgs
        // 3. Submit channel update
        // For now, we log and return the new config
        
        const newConfig = {
            batchTimeout: batchTimeout || '2s',
            maxMessageCount: maxMessageCount || 10,
            absoluteMaxBytes: absoluteMaxBytes || '10 MB',
            appliedAt: new Date().toISOString(),
            status: 'simulated' // Would be 'applied' in production
        };
        
        return newConfig;
    }

    /**
     * Start a new experiment
     */
    async startExperiment(experimentConfig) {
        const experiment = {
            id: `exp_${Date.now()}`,
            name: experimentConfig.name || 'Unnamed Experiment',
            description: experimentConfig.description || '',
            config: experimentConfig.blockchainConfig,
            startTime: new Date().toISOString(),
            status: 'running',
            baselineMetrics: this.baselineMetrics,
            results: null
        };
        
        this.currentExperiment = experiment;
        this.experiments.push(experiment);
        
        logger.info(`Started experiment: ${experiment.id}`);
        
        return experiment;
    }

    /**
     * Record baseline metrics before experiment
     */
    recordBaseline(metrics) {
        this.baselineMetrics = {
            ...metrics,
            recordedAt: new Date().toISOString()
        };
        logger.info('Baseline metrics recorded');
        return this.baselineMetrics;
    }

    /**
     * Complete current experiment with results
     */
    completeExperiment(metrics) {
        if (!this.currentExperiment) {
            throw new Error('No experiment running');
        }
        
        const experiment = this.currentExperiment;
        experiment.endTime = new Date().toISOString();
        experiment.status = 'completed';
        experiment.results = {
            finalMetrics: metrics,
            comparison: this.compareMetrics(this.baselineMetrics, metrics)
        };
        
        this.currentExperiment = null;
        
        logger.info(`Completed experiment: ${experiment.id}`);
        
        return experiment;
    }

    /**
     * Compare baseline vs experiment metrics
     */
    compareMetrics(baseline, experiment) {
        if (!baseline || !experiment) {
            return null;
        }
        
        return {
            tpsChange: {
                baseline: parseFloat(baseline.currentTps) || 0,
                experiment: parseFloat(experiment.currentTps) || 0,
                percentChange: baseline.currentTps > 0 
                    ? (((experiment.currentTps - baseline.currentTps) / baseline.currentTps) * 100).toFixed(2)
                    : 0
            },
            latencyChange: {
                baseline: parseFloat(baseline.avgLatency) || 0,
                experiment: parseFloat(experiment.avgLatency) || 0,
                percentChange: baseline.avgLatency > 0
                    ? (((experiment.avgLatency - baseline.avgLatency) / baseline.avgLatency) * 100).toFixed(2)
                    : 0
            },
            successRateChange: {
                baseline: parseFloat(baseline.successRate) || 100,
                experiment: parseFloat(experiment.successRate) || 100,
                percentChange: baseline.successRate > 0
                    ? (((experiment.successRate - baseline.successRate) / baseline.successRate) * 100).toFixed(2)
                    : 0
            },
            throughputChange: {
                baseline: baseline.totalTransactions || 0,
                experiment: experiment.totalTransactions || 0,
                difference: (experiment.totalTransactions || 0) - (baseline.totalTransactions || 0)
            }
        };
    }

    /**
     * Get all experiments
     */
    getAllExperiments() {
        return this.experiments;
    }

    /**
     * Get experiment by ID
     */
    getExperiment(id) {
        return this.experiments.find(e => e.id === id);
    }

    /**
     * Export experiment results to JSON
     */
    exportResults(experimentId) {
        const experiment = this.getExperiment(experimentId);
        if (!experiment) {
            throw new Error('Experiment not found');
        }
        
        return {
            experiment,
            exportedAt: new Date().toISOString(),
            format: 'json'
        };
    }

    /**
     * Get current experiment status
     */
    getCurrentExperiment() {
        return this.currentExperiment;
    }

    /**
     * Cancel running experiment
     */
    cancelExperiment() {
        if (this.currentExperiment) {
            this.currentExperiment.status = 'cancelled';
            this.currentExperiment.endTime = new Date().toISOString();
            const cancelled = this.currentExperiment;
            this.currentExperiment = null;
            return cancelled;
        }
        return null;
    }
}

const experimentService = new ExperimentService();
module.exports = experimentService;
