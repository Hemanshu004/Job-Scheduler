import { Worker } from 'bullmq';
import { getRedisOptions } from '../config/redis.js';
import { pool } from '../config/database.js';
import { metricsService } from '../metrics/metrics.service.js';
import { JobData } from '../queues/job.producer.js';


export class BaseWorker {
    worker;
    jobType;

    constructor(queueName, jobType, concurrency = 5) {
        this.jobType = jobType;

        this.worker = new Worker(
            queueName,
            async (job) => {
                return this.processJob(job);
            },
            {
                connection: getRedisOptions(),
                concurrency,
            },
        );

        this.setupEventHandlers();
    }

    /**
     * Abstract method - implement job processing logic
     */

    /**
     * Main job processor with status updates and metrics
     */
    async processJob(job) {
        const { jobId } = job.data;
        const startTime = Date.now();

        console.log(
            `🔄 Processing ${this.jobType} job: ${jobId} (attempt ${job.attemptsMade + 1})`,
        );

        try {
            // Update status to running
            await this.updateJobStatus(jobId, 'running');

            // Execute job-specific logic
            const result = await this.process(job);

            // Update status to completed
            await this.updateJobStatus(jobId, 'completed', undefined, {
                result: result,
                attempts: job.attemptsMade + 1,
            });

            // Record success metrics
            const duration = (Date.now() - startTime) / 1000;
            metricsService.incrementJobsCompleted(this.jobType);
            metricsService.observeJobDuration(this.jobType, 'completed', duration);

            console.log(`✅ Job ${jobId} completed in ${duration.toFixed(2)}s`);
            return result;
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            const duration = (Date.now() - startTime) / 1000;

            console.error(`❌ Job ${jobId} failed: ${errorMessage}`);

            // Check if max attempts reached
            const isLastAttempt = job.attemptsMade + 1 >= job.data.maxAttempts;

            if (isLastAttempt) {
                // Move to dead letter queue
                await this.updateJobStatus(jobId, 'dead_letter', errorMessage, {
                    attempts: job.attemptsMade + 1,
                });
                metricsService.incrementJobsFailed(this.jobType);
            } else {
                // Will be retried
                await this.updateJobStatus(jobId, 'failed', errorMessage, {
                    attempts: job.attemptsMade + 1,
                });
                metricsService.incrementJobRetries(this.jobType);
            }

            metricsService.observeJobDuration(this.jobType, 'failed', duration);

            throw error; // Re-throw for BullMQ retry handling
        }
    }

    /**
     * Update job status in database
     */
    async updateJobStatus(jobId, status, failureReason, additionalData) {
        const updates = ['status = $2'];
        const params = [jobId, status];
        let paramIndex = 3;

        if (status === 'running') {
            updates.push(`started_at = COALESCE(started_at, $${paramIndex})`);
            params.push(new Date());
            paramIndex++;
        }

        if (status === 'completed') {
            updates.push(`completed_at = $${paramIndex}`);
            params.push(new Date());
            paramIndex++;
        }

        if (status === 'failed' || status === 'dead_letter') {
            updates.push(`failed_at = $${paramIndex}`);
            params.push(new Date());
            paramIndex++;

            if (failureReason) {
                updates.push(`failure_reason = $${paramIndex}`);
                params.push(failureReason);
                paramIndex++;
            }
        }

        if (additionalData?.attempts !== undefined) {
            updates.push(`attempts = $${paramIndex}`);
            params.push(additionalData.attempts);
            paramIndex++;
        }

        if (additionalData?.result) {
            updates.push(`result = $${paramIndex}`);
            params.push(JSON.stringify(additionalData.result));
            paramIndex++;
        }

        await pool.query(`UPDATE jobs SET ${updates.join(', ')} WHERE id = $1`, params);

        // Record state transition
        await pool.query(
            `INSERT INTO job_state_history (job_id, from_status, to_status, reason)
       SELECT id, status, $2, $3 FROM jobs WHERE id = $1`,
            [jobId, status, failureReason || `Transitioned to ${status}`],
        );
    }

    /**
     * Set up event handlers for the worker
     */
    setupEventHandlers() {
        this.worker.on('completed', (job) => {
            console.log(`✅ Worker completed job: ${job.id}`);
        });

        this.worker.on('failed', (job, error) => {
            if (job) {
                console.error(`❌ Worker failed job: ${job.id}`, error.message);
            }
        });

        this.worker.on('error', (error) => {
            console.error(`🔥 Worker error:`, error);
        });
    }

    /**
     * Close the worker gracefully
     */
    async close() {
        await this.worker.close();
        console.log(`Worker for ${this.jobType} closed`);
    }
}
