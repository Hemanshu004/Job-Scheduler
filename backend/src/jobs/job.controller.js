
import { jobService } from './job.service.js';


export class JobController {
    /**
     * POST /jobs
     * Create a new job
     */
    async createJob(req, res, next) {
        try {
            const userId = req.user.userId;
            const { type, payload, scheduled_at, max_attempts, priority, idempotency_key } =
                req.body;

            // Validation
            if (!type || !payload) {
                res.status(400).json({ error: 'Type and payload are required' });
                return;
            }

            const validTypes = ['email', 'webhook', 'report'];
            if (!validTypes.includes(type)) {
                res.status(400).json({
                    error: `Invalid job type. Must be one of: ${validTypes.join(', ')}`,
                });
                return;
            }

            // Validate payload based on type
            const payloadError = this.validatePayload(type, payload);
            if (payloadError) {
                res.status(400).json({ error: payloadError });
                return;
            }

            const request = {
                type,
                payload,
                scheduled_at,
                max_attempts,
                priority,
                idempotency_key,
            };

            const job = await jobService.createJob(userId, request);
            res.status(201).json(job);
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs
     * List all jobs for user
     */
    async getJobs(req, res, next) {
        try {
            const userId = req.user.userId;
            const { status, type, limit, offset } = req.query;

            const result = await jobService.getJobs(userId, {
                status: status,
                type: type,
                limit: limit ? parseInt(limit, 10) : undefined,
                offset: offset ? parseInt(offset, 10) : undefined,
            });

            res.json(result);
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs/stats
     * Get job statistics
     */
    async getStats(req, res, next) {
        try {
            const userId = req.user.userId;
            const stats = await jobService.getJobStats(userId);
            res.json(stats);
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs/timeline
     * Get jobs over time for charts
     */
    async getTimeline(req, res, next) {
        try {
            const userId = req.user.userId;
            const days = req.query.days ? parseInt(req.query.days, 10) : 7;
            const timeline = await jobService.getJobsOverTime(userId, days);
            res.json(timeline);
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs/:id
     * Get job details with history
     */
    async getJob(req, res, next) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;

            const result = await jobService.getJobById(id, userId);
            if (!result) {
                res.status(404).json({ error: 'Job not found' });
                return;
            }

            res.json(result);
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /jobs/:id/retry
     * Retry a failed job
     */
    async retryJob(req, res, next) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;

            const job = await jobService.retryJob(id, userId);
            res.json(job);
        } catch (error) {
            if (error instanceof Error) {
                if (error.message === 'Job not found') {
                    res.status(404).json({ error: error.message });
                    return;
                }
                if (error.message.includes('Only failed')) {
                    res.status(400).json({ error: error.message });
                    return;
                }
            }
            next(error);
        }
    }

    /**
     * POST /jobs/:id/cancel
     * Cancel a pending job
     */
    async cancelJob(req, res, next) {
        try {
            const userId = req.user.userId;
            const { id } = req.params;

            const job = await jobService.cancelJob(id, userId);
            res.json(job);
        } catch (error) {
            if (error instanceof Error) {
                if (error.message === 'Job not found') {
                    res.status(404).json({ error: error.message });
                    return;
                }
                if (error.message.includes('Only pending')) {
                    res.status(400).json({ error: error.message });
                    return;
                }
            }
            next(error);
        }
    }

    /**
     * Validate job payload based on type
     */
    validatePayload(type, payload) {
        const p = payload;

        switch (type) {
            case 'email':
                if (!p.to || typeof p.to !== 'string') return 'Email payload requires "to" address';
                if (!p.subject || typeof p.subject !== 'string')
                    return 'Email payload requires "subject"';
                if (!p.body || typeof p.body !== 'string') return 'Email payload requires "body"';
                break;

            case 'webhook':
                if (!p.url || typeof p.url !== 'string') return 'Webhook payload requires "url"';
                if (!p.body || typeof p.body !== 'object')
                    return 'Webhook payload requires "body" object';
                break;

            case 'report':
                if (!p.reportType || typeof p.reportType !== 'string')
                    return 'Report payload requires "reportType"';
                break;
        }

        return null;
    }
}

export const jobController = new JobController();
