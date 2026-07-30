import { pool } from '../config/database.js';
import { jobProducer } from '../queues/job.producer.js';
import { metricsService } from '../metrics/metrics.service.js';
import { isValidTransition } from './job.model.js';

export class JobService {
    /**
     * Create a new job and queue it
     */
    async createJob(userId, request) {
        const {
            type,
            payload,
            scheduled_at,
            max_attempts = 3,
            priority = 0,
            idempotency_key,
        } = request;

        // Check idempotency
        if (idempotency_key) {
            const existing = await this.findByIdempotencyKey(idempotency_key);
            if (existing) {
                return existing;
            }
        }

        // Insert job
        const result = await pool.query(
            `INSERT INTO jobs (user_id, type, payload, max_attempts, priority, scheduled_at, idempotency_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
            [
                userId,
                type,
                JSON.stringify(payload),
                max_attempts,
                priority,
                scheduled_at || null,
                idempotency_key,
            ],
        );

        const job = result.rows[0];

        // Record state transition
        await this.recordStateTransition(job.id, null, 'created', 'Job created');

        // Queue the job
        await this.queueJob(job);

        // Record metrics
        metricsService.incrementJobsCreated(type);

        return job;
    }

    /**
     * Queue a job to BullMQ
     */
    async queueJob(job) {
        const delay = job.scheduled_at
            ? Math.max(0, new Date(job.scheduled_at).getTime() - Date.now())
            : 0;

        await jobProducer.addJob(
            job.type,
            {
                jobId: job.id,
                payload: job.payload,
                attempt: job.attempts + 1,
                maxAttempts: job.max_attempts,
            },
            {
                delay,
                attempts: job.max_attempts,
                backoff: {
                    type: 'exponential',
                    delay: 1000,
                },
                priority: job.priority,
            },
        );

        await this.updateJobStatus(job.id, 'queued', 'Job queued to BullMQ');
    }

    /**
     * Get all jobs for a user with filters
     */
    async getJobs(userId, filters = {}) {
        const { status, type, limit = 50, offset = 0 } = filters;

        let whereClause = 'WHERE user_id = $1';
        const params = [userId];
        let paramIndex = 2;

        if (status) {
            whereClause += ` AND status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        if (type) {
            whereClause += ` AND type = $${paramIndex}`;
            params.push(type);
            paramIndex++;
        }

        // Get total count
        const countResult = await pool.query(`SELECT COUNT(*) FROM jobs ${whereClause}`, params);

        // Get paginated results
        const result = await pool.query(
            `SELECT * FROM jobs ${whereClause} 
       ORDER BY created_at DESC 
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
            [...params, limit, offset],
        );

        return {
            jobs: result.rows,
            total: parseInt(countResult.rows[0].count, 10),
        };
    }

    /**
     * Get job by ID with state history
     */
    async getJobById(jobId, userId) {
        let query = 'SELECT * FROM jobs WHERE id = $1';
        const params = [jobId];

        if (userId) {
            query += ' AND user_id = $2';
            params.push(userId);
        }

        const jobResult = await pool.query(query, params);
        if (jobResult.rows.length === 0) {
            return null;
        }

        const historyResult = await pool.query(
            'SELECT * FROM job_state_history WHERE job_id = $1 ORDER BY created_at ASC',
            [jobId],
        );

        return {
            job: jobResult.rows[0],
            history: historyResult.rows,
        };
    }

    /**
     * Retry a failed job
     */
    async retryJob(jobId, userId) {
        const result = await this.getJobById(jobId, userId);
        if (!result) {
            throw new Error('Job not found');
        }

        const { job } = result;

        if (!['failed', 'dead_letter'].includes(job.status)) {
            throw new Error('Only failed or dead letter jobs can be retried');
        }

        // Reset job state
        const updateResult = await pool.query(
            `UPDATE jobs 
       SET status = 'created', attempts = 0, failure_reason = NULL, failed_at = NULL
       WHERE id = $1
       RETURNING *`,
            [jobId],
        );

        const updatedJob = updateResult.rows[0];

        await this.recordStateTransition(jobId, job.status, 'created', 'Manual retry requested');

        // Re-queue the job
        await this.queueJob(updatedJob);

        return updatedJob;
    }

    /**
     * Cancel a pending job
     */
    async cancelJob(jobId, userId) {
        const result = await this.getJobById(jobId, userId);
        if (!result) {
            throw new Error('Job not found');
        }

        const { job } = result;

        if (!['created', 'queued'].includes(job.status)) {
            throw new Error('Only pending jobs can be cancelled');
        }

        const updateResult = await pool.query(
            `UPDATE jobs SET status = 'cancelled' WHERE id = $1 RETURNING *`,
            [jobId],
        );

        await this.recordStateTransition(jobId, job.status, 'cancelled', 'Job cancelled by user');

        return updateResult.rows[0];
    }

    /**
     * Update job status (used by workers)
     */
    async updateJobStatus(jobId, status, reason, additionalData) {
        // Get current job
        const currentResult = await pool.query('SELECT * FROM jobs WHERE id = $1', [jobId]);

        if (currentResult.rows.length === 0) {
            throw new Error('Job not found');
        }

        const currentJob = currentResult.rows[0];

        // Validate transition
        if (!isValidTransition(currentJob.status, status)) {
            throw new Error(`Invalid status transition from ${currentJob.status} to ${status}`);
        }

        // Build update query
        const updates = ['status = $2'];
        const params = [jobId, status];
        let paramIndex = 3;

        if (status === 'running' && !currentJob.started_at) {
            updates.push(`started_at = $${paramIndex}`);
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
            if (reason) {
                updates.push(`failure_reason = $${paramIndex}`);
                params.push(reason);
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

        const updateResult = await pool.query(
            `UPDATE jobs SET ${updates.join(', ')} WHERE id = $1 RETURNING *`,
            params,
        );

        // Record state transition
        await this.recordStateTransition(jobId, currentJob.status, status, reason);

        return updateResult.rows[0];
    }

    /**
     * Record state transition in history
     */
    async recordStateTransition(jobId, fromStatus, toStatus, reason, metadata) {
        await pool.query(
            `INSERT INTO job_state_history (job_id, from_status, to_status, reason, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
            [
                jobId,
                fromStatus,
                toStatus,
                reason || null,
                metadata ? JSON.stringify(metadata) : null,
            ],
        );
    }

    /**
     * Find job by idempotency key
     */
    async findByIdempotencyKey(key) {
        const result = await pool.query('SELECT * FROM jobs WHERE idempotency_key = $1', [key]);
        return result.rows[0] || null;
    }

    /**
     * Get job statistics for dashboard
     */
    async getJobStats(userId) {
        const result = await pool.query(
            `SELECT status, COUNT(*) as count 
       FROM jobs 
       WHERE user_id = $1 
       GROUP BY status`,
            [userId],
        );

        const stats = {
            total: 0,
            created: 0,
            queued: 0,
            running: 0,
            completed: 0,
            failed: 0,
            retrying: 0,
            dead_letter: 0,
            cancelled: 0,
        };

        for (const row of result.rows) {
            stats[row.status] = parseInt(row.count, 10);
            stats.total += parseInt(row.count, 10);
        }

        return stats;
    }

    /**
     * Get jobs over time for charts
     */
    async getJobsOverTime(userId, days = 7) {
        const result = await pool.query(
            `SELECT 
         DATE(created_at) as date,
         status,
         COUNT(*) as count
       FROM jobs
       WHERE user_id = $1 AND created_at > NOW() - INTERVAL '${days} days'
       GROUP BY DATE(created_at), status
       ORDER BY date`,
            [userId],
        );

        return result.rows.map((row) => ({
            date: row.date,
            status: row.status,
            count: parseInt(row.count, 10),
        }));
    }
}

export const jobService = new JobService();
