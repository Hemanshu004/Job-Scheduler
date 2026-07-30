import express from 'express';
import { config } from '../config/index.js';
import { testDatabaseConnection, closeDatabaseConnection } from '../config/database.js';
import { closeRedisConnection } from '../config/redis.js';
import { closeQueues } from '../queues/queue.manager.js';
import { metricsService } from '../metrics/metrics.service.js';

// Import workers - this starts them
import { emailWorker } from './email.worker.js';
import { webhookWorker } from './webhook.worker.js';
import { reportWorker } from './report.worker.js';

const app = express();

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', workers: ['email', 'webhook', 'report'] });
});

// Metrics endpoint for worker process
app.get('/metrics', async (req, res) => {
    res.set('Content-Type', metricsService.getContentType());
    res.end(await metricsService.getMetrics());
});

async function startWorkers() {
    console.log('🚀 Starting worker processes...\n');

    try {
        // Test database connection
        await testDatabaseConnection();

        // Start metrics server
        const server = app.listen(config.workerPort, () => {
            console.log(
                `📊 Worker metrics available at http://localhost:${config.workerPort}/metrics`,
            );
        });

        console.log('\n✅ All workers are running and processing jobs\n');

        // Graceful shutdown
        const shutdown = async (signal) => {
            console.log(`\n${signal} received. Shutting down gracefully...`);

            // Close workers first (wait for active jobs)
            await emailWorker.close();
            await webhookWorker.close();
            await reportWorker.close();

            // Close connections
            await closeQueues();
            await closeRedisConnection();
            await closeDatabaseConnection();

            server.close(() => {
                console.log('Worker process shut down complete');
                process.exit(0);
            });
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    } catch (error) {
        console.error('❌ Failed to start workers:', error);
        process.exit(1);
    }
}

startWorkers();
