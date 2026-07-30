import client, { Registry, Counter, Histogram, Gauge } from 'prom-client';

/**
 * Metrics Service
 * Exposes Prometheus metrics for job scheduling system
 */
class MetricsService {
    registry;

    // Counters
    jobsCreatedTotal;
    jobsCompletedTotal;
    jobsFailedTotal;
    jobRetryTotal;

    // Histograms
    jobExecutionDuration;

    // Gauges
    activeJobs;

    constructor() {
        // Create a new registry (don't use default to avoid conflicts)
        this.registry = new Registry();

        // Add default metrics (CPU, memory, etc.)
        client.collectDefaultMetrics({ register: this.registry });

        // Jobs Created Counter
        this.jobsCreatedTotal = new Counter({
            name: 'jobs_created_total',
            help: 'Total number of jobs created',
            labelNames: ['job_type'],
            registers: [this.registry],
        });

        // Jobs Completed Counter
        this.jobsCompletedTotal = new Counter({
            name: 'jobs_completed_total',
            help: 'Total number of jobs completed successfully',
            labelNames: ['job_type'],
            registers: [this.registry],
        });

        // Jobs Failed Counter
        this.jobsFailedTotal = new Counter({
            name: 'jobs_failed_total',
            help: 'Total number of jobs that failed (after all retries)',
            labelNames: ['job_type'],
            registers: [this.registry],
        });

        // Job Retry Counter
        this.jobRetryTotal = new Counter({
            name: 'job_retry_total',
            help: 'Total number of job retry attempts',
            labelNames: ['job_type'],
            registers: [this.registry],
        });

        // Job Execution Duration Histogram
        this.jobExecutionDuration = new Histogram({
            name: 'job_execution_duration_seconds',
            help: 'Duration of job execution in seconds',
            labelNames: ['job_type', 'status'],
            buckets: [0.1, 0.5, 1, 2, 5, 10, 30, 60, 120, 300],
            registers: [this.registry],
        });

        // Active Jobs Gauge
        this.activeJobs = new Gauge({
            name: 'jobs_active',
            help: 'Number of currently active (running) jobs',
            labelNames: ['job_type'],
            registers: [this.registry],
        });
    }

    // Counter methods
    incrementJobsCreated(jobType) {
        this.jobsCreatedTotal.labels(jobType).inc();
    }

    incrementJobsCompleted(jobType) {
        this.jobsCompletedTotal.labels(jobType).inc();
    }

    incrementJobsFailed(jobType) {
        this.jobsFailedTotal.labels(jobType).inc();
    }

    incrementJobRetries(jobType) {
        this.jobRetryTotal.labels(jobType).inc();
    }

    // Histogram methods
    observeJobDuration(jobType, status, durationSeconds) {
        this.jobExecutionDuration.labels(jobType, status).observe(durationSeconds);
    }

    // Gauge methods
    setActiveJobs(jobType, count) {
        this.activeJobs.labels(jobType).set(count);
    }

    incrementActiveJobs(jobType) {
        this.activeJobs.labels(jobType).inc();
    }

    decrementActiveJobs(jobType) {
        this.activeJobs.labels(jobType).dec();
    }

    // Get metrics in Prometheus format
    async getMetrics() {
        return this.registry.metrics();
    }

    // Get content type for Prometheus response
    getContentType() {
        return this.registry.contentType;
    }
}

export const metricsService = new MetricsService();
