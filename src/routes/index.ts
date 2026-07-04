import { Router } from 'express';
import healthRoutes from './health.routes';
import metricsRoutes from './metrics.routes';
import adminRoutes from './admin.routes';
import webhookRoutes from './webhook.routes';
import { metricsPath } from '../lib/metrics';

const router = Router();

router.use('/health', healthRoutes);
router.use(metricsPath, metricsRoutes);
router.use('/admin', adminRoutes);
router.use('/webhooks', webhookRoutes);

export default router;
