import { Queue } from 'bullmq';
import { redisConnection } from '../lib/redis';

export const DELIVERY_QUEUE_NAME = 'webhook-delivery';
export const DLQ_QUEUE_NAME = 'webhook-dlq';

export const DELIVERY_JOB_NAME = 'deliver';
export const DLQ_JOB_NAME = 'dead-letter';

export interface DeliveryJobData {
  eventId: string;
}

export interface DeadLetterJobData {
  eventId: string;
  reason: string;
  failedAt: string;
}

const defaultJobOptions = {
  attempts: 5,
  backoff: {
    type: 'exponential' as const,
    delay: 1000,
  },
  removeOnComplete: 1000,
  removeOnFail: false,
};

export const deliveryQueue = new Queue<DeliveryJobData>(DELIVERY_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions,
});

export const dlqQueue = new Queue<DeadLetterJobData>(DLQ_QUEUE_NAME, {
  connection: redisConnection,
});

export async function enqueueDelivery(eventId: string): Promise<void> {
  await deliveryQueue.add('deliver', { eventId }, {
    jobId: `delivery-${eventId}-${Date.now()}`,
  });
}

export async function addToDeadLetterQueue(
  data: DeadLetterJobData,
): Promise<void> {
  await dlqQueue.add('dead-letter', data, {
    jobId: `dlq-${data.eventId}`,
  });
}
