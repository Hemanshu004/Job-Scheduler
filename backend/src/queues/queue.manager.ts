import { Queue } from 'bullmq';
import { getRedisOptions } from '../config/redis';
import { JobType } from '../jobs/job.model';

// Queue names for each job type
export const QUEUE_NAMES: Record<JobType, string> = {
    email: 'email-jobs',
    webhook: 'webhook-jobs',
    report: 'report-jobs',
};

// Dead Letter Queue for failed jobs
export const DLQ_NAME = 'dead-letter-queue';

// Create queues with connection options
const connection = getRedisOptions();

export const emailQueue = new Queue(QUEUE_NAMES.email, {
    connection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
        removeOnComplete: {
            count: 1000,
            age: 24 * 3600, // 24 hours
        },
        removeOnFail: {
            count: 5000,
            age: 7 * 24 * 3600, // 7 days
        },
    },
});

export const webhookQueue = new Queue(QUEUE_NAMES.webhook, {
    connection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
        removeOnComplete: {
            count: 1000,
            age: 24 * 3600,
        },
        removeOnFail: {
            count: 5000,
            age: 7 * 24 * 3600,
        },
    },
});

export const reportQueue = new Queue(QUEUE_NAMES.report, {
    connection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000,
        },
        removeOnComplete: {
            count: 500,
            age: 24 * 3600,
        },
        removeOnFail: {
            count: 2000,
            age: 7 * 24 * 3600,
        },
    },
});

export const deadLetterQueue = new Queue(DLQ_NAME, {
    connection,
});

// Get queue by job type
export function getQueueByType(type: JobType): Queue {
    switch (type) {
        case 'email':
            return emailQueue;
        case 'webhook':
            return webhookQueue;
        case 'report':
            return reportQueue;
        default:
            throw new Error(`Unknown job type: ${type}`);
    }
}

// Close all queues gracefully
export async function closeQueues(): Promise<void> {
    await Promise.all([
        emailQueue.close(),
        webhookQueue.close(),
        reportQueue.close(),
        deadLetterQueue.close(),
    ]);
    console.log('All queues closed');
}
