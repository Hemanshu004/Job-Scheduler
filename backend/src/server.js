import app from './app.js';
import { config } from './config/index.js';
import { testDatabaseConnection, closeDatabaseConnection } from './config/database.js';
import { closeRedisConnection } from './config/redis.js';
import { closeQueues } from './queues/queue.manager.js';

async function startServer() {
    console.log('🚀 Starting Job Scheduler API...\n');

    try {
        // Test database connection
        await testDatabaseConnection();

        // Start server
        const server = app.listen(config.port, () => {
            console.log(`\n✅ API server running on http://localhost:${config.port}`);
            console.log(`📊 Metrics available at http://localhost:${config.port}/metrics`);
            console.log(`🏥 Health check at http://localhost:${config.port}/health\n`);
        });

        // Graceful shutdown
        const shutdown = async (signal) => {
            console.log(`\n${signal} received. Shutting down gracefully...`);

            server.close(async () => {
                console.log('HTTP server closed');

                await closeQueues();
                await closeRedisConnection();
                await closeDatabaseConnection();

                console.log('All connections closed. Exiting.');
                process.exit(0);
            });

            // Force exit after 30 seconds
            setTimeout(() => {
                console.error('Forced shutdown after timeout');
                process.exit(1);
            }, 30000);
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

startServer();
