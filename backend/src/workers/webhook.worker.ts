import { Job } from 'bullmq';
import axios, { AxiosError } from 'axios';
import { BaseWorker } from './worker.base';
import { JobData } from '../queues/job.producer';
import { QUEUE_NAMES } from '../queues/queue.manager';
import { WebhookJobPayload } from '../jobs/job.model';

export class WebhookWorker extends BaseWorker {
    constructor() {
        super(QUEUE_NAMES.webhook, 'webhook', 10);
        console.log('🔗 Webhook worker started');
    }

    protected async process(job: Job<JobData>): Promise<unknown> {
        const payload = job.data.payload as WebhookJobPayload;

        console.log(`🔗 Sending webhook to: ${payload.url}`);
        console.log(`   Method: ${payload.method || 'POST'}`);

        const timeout = payload.timeout || 30000; // Default 30s timeout
        const method = payload.method || 'POST';

        try {
            const response = await axios({
                method,
                url: payload.url,
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'JobScheduler-Webhook/1.0',
                    'X-Job-ID': job.data.jobId,
                    'X-Attempt': String(job.attemptsMade + 1),
                    ...payload.headers,
                },
                data: payload.body,
                timeout,
                validateStatus: (status) => status >= 200 && status < 300,
            });

            return {
                statusCode: response.status,
                statusText: response.statusText,
                headers: response.headers,
                data: response.data,
                deliveredAt: new Date().toISOString(),
            };
        } catch (error) {
            if (error instanceof AxiosError) {
                const statusCode = error.response?.status;
                const errorMessage = error.response?.data?.message || error.message;

                // Log detailed error info
                console.error(`🔗 Webhook failed: ${statusCode} - ${errorMessage}`);

                // Include response details in error for debugging
                const enhancedError = new Error(
                    `Webhook failed with status ${statusCode}: ${errorMessage}`
                );
                (enhancedError as Error & { statusCode?: number }).statusCode = statusCode;
                throw enhancedError;
            }

            throw error;
        }
    }
}

export const webhookWorker = new WebhookWorker();
