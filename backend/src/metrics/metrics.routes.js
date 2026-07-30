import { Router } from 'express';
import { metricsService } from './metrics.service.js';

const router = Router();

/**
 * GET /metrics
 * Prometheus metrics endpoint
 */
router.get('/', async (req, res) => {
    try {
        res.set('Content-Type', metricsService.getContentType());
        res.end(await metricsService.getMetrics());
    } catch (error) {
        console.error('Error getting metrics:', error);
        res.status(500).json({ error: 'Failed to get metrics' });
    }
});

export default router;
