import { Router } from 'express';
import { jobController } from './job.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = Router();

// All job routes are protected
router.use(authMiddleware);

// Job CRUD
router.post('/', jobController.createJob.bind(jobController));
router.get('/', jobController.getJobs.bind(jobController));
router.get('/stats', jobController.getStats.bind(jobController));
router.get('/timeline', jobController.getTimeline.bind(jobController));
router.get('/:id', jobController.getJob.bind(jobController));

// Job actions
router.post('/:id/retry', jobController.retryJob.bind(jobController));
router.post('/:id/cancel', jobController.cancelJob.bind(jobController));

export default router;
