import { Job, Worker } from 'bullmq';
import { redisConnection } from '../lib/redis';
import { logger } from '../lib/logger';
import { DeliveryService } from '../services/DeliveryService';
import {
  DELIVERY_JOB_NAME,
  DELIVERY_QUEUE_NAME,
  DLQ_JOB_NAME,
  DLQ_QUEUE_NAME,
  DeliveryJobData,
  DeadLetterJobData,
} from './deliveryQueue';

const deliveryService = new DeliveryService();

export function createDeliveryWorker(): Worker<DeliveryJobData> {
  const worker = new Worker<DeliveryJobData>(
    DELIVERY_QUEUE_NAME,
    async (job: Job<DeliveryJobData>) => {
      const attemptNumber = job.attemptsMade + 1;
      await deliveryService.deliver(job.data.eventId, attemptNumber);
    },
    {
      connection: redisConnection,
      concurrency: 5,
    },
  );

  worker.on('failed', async (job, err) => {
    if (!job) return;

    const maxAttempts = job.opts.attempts ?? 5;
    if (job.attemptsMade >= maxAttempts) {
      const reason =
        err instanceof Error ? err.message : 'Max delivery attempts exceeded';
      await deliveryService.handleFinalFailure(job.data.eventId, reason);
    }
  });

  worker.on('error', (err) => {
    logger.error('Delivery worker error', { message: err.message });
  });

  return worker;
}

export function createDlqWorker(): Worker<DeadLetterJobData> {
  const worker = new Worker<DeadLetterJobData>(
    DLQ_QUEUE_NAME,
    async (job: Job<DeadLetterJobData>) => {
      logger.warn('Dead letter job recorded', {
        eventId: job.data.eventId,
        reason: job.data.reason,
        failedAt: job.data.failedAt,
      });
    },
    { connection: redisConnection, concurrency: 1 },
  );

  worker.on('error', (err) => {
    logger.error('DLQ worker error', { message: err.message });
  });

  return worker;
}

export { DELIVERY_JOB_NAME, DLQ_JOB_NAME };
