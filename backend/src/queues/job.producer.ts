import { JobsOptions } from 'bullmq';
import { JobType, JobPayload } from '../jobs/job.model';
import { getQueueByType } from './queue.manager';

export interface JobData {
    jobId: string;
    payload: JobPayload;
    attempt: number;
    maxAttempts: number;
}

export class JobProducer {
    /**
     * Add a job to the appropriate queue
     */
    async addJob(
        type: JobType,
        data: JobData,
        options: JobsOptions = {}
    ): Promise<string> {
        const queue = getQueueByType(type);

        const job = await queue.add(type, data, {
            ...options,
            jobId: data.jobId, // Use database ID as BullMQ job ID for tracking
        });

        console.log(`📤 Job ${data.jobId} added to ${type} queue`);
        return job.id!;
    }

    /**
     * Add a delayed job (scheduled for future)
     */
    async addDelayedJob(
        type: JobType,
        data: JobData,
        delayMs: number,
        options: JobsOptions = {}
    ): Promise<string> {
        return this.addJob(type, data, {
            ...options,
            delay: delayMs,
        });
    }

    /**
     * Add job to Dead Letter Queue
     */
    async addToDeadLetter(
        type: JobType,
        data: JobData,
        failureReason: string
    ): Promise<void> {
        const { deadLetterQueue } = await import('./queue.manager');

        await deadLetterQueue.add('dead-letter', {
            ...data,
            originalType: type,
            failureReason,
            movedAt: new Date().toISOString(),
        });

        console.log(`☠️ Job ${data.jobId} moved to Dead Letter Queue`);
    }
}

export const jobProducer = new JobProducer();
