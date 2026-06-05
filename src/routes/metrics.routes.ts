import { Router } from 'express';
import { MetricsController } from '../controllers/MetricsController';

const router = Router();

router.get('/', MetricsController.get);

export default router;
