import { config } from './config';
import { logger } from './lib/logger';
import {
  createDeliveryWorker,
  createDlqWorker,
} from './workers/deliveryWorker';

async function bootstrap(): Promise<void> {
  const deliveryWorker = createDeliveryWorker();
  const dlqWorker = createDlqWorker();

  logger.info('WebhookBridge worker started', {
    env: config.NODE_ENV,
    deliveryQueue: 'webhook-delivery',
    dlqQueue: 'webhook-dlq',
  });

  const shutdown = async (signal: string) => {
    logger.info('Worker shutting down', { signal });
    await deliveryWorker.close();
    await dlqWorker.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start worker', { err });
  process.exit(1);
});
