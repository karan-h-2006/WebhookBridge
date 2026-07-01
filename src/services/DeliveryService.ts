import { AppError, ErrorCodes } from '../errors/AppError';
import { EndpointRepository } from '../repositories/EndpointRepository';
import { EventRepository } from '../repositories/EventRepository';
import { DeliveryRepository } from '../repositories/DeliveryRepository';
import { DeadLetterRepository } from '../repositories/DeadLetterRepository';
import {
  deliveryAttemptsTotal,
  deliveryDurationSeconds,
  deliveryFailuresTotal,
} from '../lib/metrics';
import { logger } from '../lib/logger';
import { redis } from '../lib/redis';
import { addToDeadLetterQueue } from '../workers/deliveryQueue';

const FORWARD_HEADERS = [
  'content-type',
  'user-agent',
  'x-request-id',
  'x-github-event',
  'x-github-delivery',
  'stripe-account',
];

export class DeliveryService {
  constructor(
    private readonly eventRepository = new EventRepository(),
    private readonly endpointRepository = new EndpointRepository(),
    private readonly deliveryRepository = new DeliveryRepository(),
    private readonly deadLetterRepository = new DeadLetterRepository(),
  ) {}

  async deliver(eventId: string, attemptNumber: number): Promise<void> {
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError(ErrorCodes.NOT_FOUND, 'Event not found', 404);
    }

    const endpoint = await this.endpointRepository.findById(event.endpointId);
    if (!endpoint) {
      throw new AppError(ErrorCodes.NOT_FOUND, 'Endpoint not found', 404);
    }

    const rawBody = Buffer.from(event.rawBody);
    const headers = this.buildForwardHeaders(event.headers as Record<string, string>);

    const endTimer = deliveryDurationSeconds.labels(eventId).startTimer();

    try {
      const response = await fetch(endpoint.targetUrl, {
        method: 'POST',
        headers,
        body: rawBody,
        signal: AbortSignal.timeout(30_000),
      });

      const responseText = await response.text();

      await this.deliveryRepository.createAttempt({
        eventId,
        attemptNumber,
        statusCode: response.status,
        responseBody: responseText,
        error: response.ok ? null : `HTTP ${response.status}`,
      });

      if (response.ok) {
        deliveryAttemptsTotal.labels(eventId, 'true').inc();
        await this.eventRepository.updateStatus(eventId, 'delivered');
        
        try {
          await redis.publish('events:delivery', JSON.stringify({ eventId, status: 'delivered', attemptNumber }));
        } catch (err) {
          logger.error('Failed to publish delivery event', { error: err });
        }

        logger.info('Webhook delivered', { eventId, attemptNumber });
        return;
      }

      deliveryAttemptsTotal.labels(eventId, 'false').inc();
      throw new Error(`Target returned HTTP ${response.status}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delivery failed';

      await this.deliveryRepository.createAttempt({
        eventId,
        attemptNumber,
        statusCode: null,
        responseBody: null,
        error: message,
      });

      deliveryAttemptsTotal.labels(eventId, 'false').inc();
      throw err;
    } finally {
      endTimer();
    }
  }

  async handleFinalFailure(eventId: string, reason: string): Promise<void> {
    const event = await this.eventRepository.findByIdWithRelations(eventId);
    if (!event) {
      return;
    }

    deliveryFailuresTotal.labels(eventId).inc();
    await this.eventRepository.updateStatus(eventId, 'failed');

    try {
      await redis.publish('events:delivery', JSON.stringify({ eventId, status: 'failed', reason }));
    } catch (err) {
      logger.error('Failed to publish delivery event', { error: err });
    }

    const existing = await this.deadLetterRepository.findByEventId(eventId);
    if (!existing) {
      await this.deadLetterRepository.create({
        eventId,
        reason,
        payload: {
          endpointId: event.endpointId,
          requestId: event.requestId,
          headers: event.headers,
          rawBodyBase64: Buffer.from(event.rawBody).toString('base64'),
        },
      });
    }

    await addToDeadLetterQueue({
      eventId,
      reason,
      failedAt: new Date().toISOString(),
    });

    logger.error('Webhook moved to dead letter queue', { eventId, reason });
  }

  private buildForwardHeaders(
    storedHeaders: Record<string, string>,
  ): Record<string, string> {
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-webhookbridge-relay': 'true',
    };

    for (const key of FORWARD_HEADERS) {
      const match = Object.entries(storedHeaders).find(
        ([k]) => k.toLowerCase() === key,
      );
      if (match) {
        headers[match[0]] = match[1];
      }
    }

    return headers;
  }
}
