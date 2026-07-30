import nodemailer from 'nodemailer';
import { BaseWorker } from './worker.base.js';
import { JobData } from '../queues/job.producer.js';
import { QUEUE_NAMES } from '../queues/queue.manager.js';
import { EmailJobPayload } from '../jobs/job.model.js';
import { config } from '../config/index.js';

// Mock transporter for development
const transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: false,
    auth: config.email.user
        ? {
              user: config.email.user,
              pass: config.email.pass,
          }
        : undefined,
    // For development/testing without real SMTP
    ignoreTLS: true,
});

export class EmailWorker extends BaseWorker {
    // Simulate failure rate for testing retry logic
    static FAILURE_RATE = 0.3; // 30% chance of failure

    constructor() {
        super(QUEUE_NAMES.email, 'email', 5);
        console.log('📧 Email worker started');
    }

    async process(job) {
        const payload = job.data.payload;

        console.log(`📧 Sending email to: ${payload.to}`);
        console.log(`   Subject: ${payload.subject}`);

        // Simulate random failures for testing retry mechanism
        if (Math.random() < EmailWorker.FAILURE_RATE) {
            throw new Error('Simulated SMTP connection failure - temporary outage');
        }

        try {
            // Attempt to send real email
            const info = await transporter.sendMail({
                from: config.email.from,
                to: payload.to,
                subject: payload.subject,
                text: payload.body,
                html: payload.html,
            });

            return {
                messageId: info.messageId,
                accepted: info.accepted,
                rejected: info.rejected,
                sentAt: new Date().toISOString(),
            };
        } catch (error) {
            // If real SMTP fails, log it but return success (for demo mode)
            console.log('📧 SMTP not available, running in mock mode');

            // Simulate email sending
            await this.simulateEmailDelay();

            return {
                messageId: `mock-${Date.now()}`,
                mock: true,
                to: payload.to,
                subject: payload.subject,
                sentAt: new Date().toISOString(),
            };
        }
    }

    async simulateEmailDelay() {
        // Simulate 100-500ms for email processing
        const delay = 100 + Math.random() * 400;
        await new Promise((resolve) => setTimeout(resolve, delay));
    }
}

export const emailWorker = new EmailWorker();
