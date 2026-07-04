import { Router } from 'express';
import express from 'express';
import { config } from '../config';
import { WebhookController } from '../controllers/WebhookController';

const router = Router();

router.post(
  '/:endpointId',
  express.raw({
    type: '*/*',
    limit: config.WEBHOOK_MAX_BODY_BYTES,
  }),
  WebhookController.receive,
);

export default router;
