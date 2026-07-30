import express from 'express';
import cors from 'cors';
import authRoutes from './auth/auth.routes.js';
import jobRoutes from './jobs/job.routes.js';
import metricsRoutes from './metrics/metrics.routes.js';
import { errorHandler } from './middlewares/error.middleware.js';

const app = express();

// Middleware
app.use(
    cors({
        origin: process.env.CORS_ORIGIN || '*',
        credentials: true,
    }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
    });
    next();
});

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'job-scheduler-api',
    });
});

// API Routes
app.use('/auth', authRoutes);
app.use('/jobs', jobRoutes);
app.use('/metrics', metricsRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use(errorHandler);

export default app;
