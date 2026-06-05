import { WebhookEvent, WebhookProvider } from '@prisma/client';
import { AppError, ErrorCodes } from '../errors/AppError';
import { EndpointRepository } from '../repositories/EndpointRepository';
import { EventRepository } from '../repositories/EventRepository';
import { SearchRepository } from '../repositories/SearchRepository';
import { SignatureService } from './SignatureService';
import { enqueueDelivery } from '../workers/deliveryQueue';
import {
  webhookReceivedTotal,
  webhookVerifiedTotal,
} from '../lib/metrics';
import { logger } from '../lib/logger';

export interface IngestWebhookInput {
  endpointId: string;
  rawBody: Buffer;
  headers: Record<string, string | string[] | undefined>;
  requestId: string;
}

export interface IngestWebhookResult {
  eventId: string;
}

export class WebhookIngestService {
  constructor(
    private readonly endpointRepository = new EndpointRepository(),
    private readonly eventRepository = new EventRepository(),
    private readonly signatureService = new SignatureService(),
    private readonly searchRepository = new SearchRepository(),
  ) {}

  async ingest(input: IngestWebhookInput): Promise<IngestWebhookResult> {
    const endpoint = await this.endpointRepository.findById(input.endpointId);

    if (!endpoint) {
      throw new AppError(
        ErrorCodes.NOT_FOUND,
        'Webhook endpoint not found',
        404,
      );
    }

    if (!endpoint.enabled) {
      throw new AppError(
        ErrorCodes.ENDPOINT_DISABLED,
        'Webhook endpoint is disabled',
        403,
      );
    }

    webhookReceivedTotal
      .labels(endpoint.id, endpoint.provider)
      .inc();

    this.signatureService.verify({
      provider: endpoint.provider,
      secret: endpoint.secret,
      rawBody: input.rawBody,
      headers: input.headers,
      signatureHeader: endpoint.signatureHeader,
    });

    webhookVerifiedTotal
      .labels(endpoint.id, endpoint.provider, 'true')
      .inc();

    const idempotencyKey = this.extractIdempotencyKey(input.headers);
    if (idempotencyKey) {
      const existing = await this.eventRepository.findByIdempotencyKey(
        endpoint.id,
        idempotencyKey,
      );
      if (existing) {
        logger.info('Duplicate webhook ignored (idempotency)', {
          eventId: existing.id,
          idempotencyKey,
        });
        return { eventId: existing.id };
      }
    }

    const sanitizedHeaders = this.sanitizeHeaders(input.headers);

    const event = await this.eventRepository.create({
      endpointId: endpoint.id,
      requestId: input.requestId,
      headers: sanitizedHeaders,
      rawBody: input.rawBody,
      verified: true,
      idempotencyKey,
      status: 'received',
    });

    await enqueueDelivery(event.id);

    await this.eventRepository.updateStatus(event.id, 'queued');

    void this.indexEventAsync(event, endpoint.provider);

    return { eventId: event.id };
  }

  private extractIdempotencyKey(
    headers: Record<string, string | string[] | undefined>,
  ): string | null {
    const key =
      headers['idempotency-key'] ??
      headers['x-idempotency-key'] ??
      headers['Idempotency-Key'];
    if (typeof key === 'string' && key.length > 0) {
      return key;
    }
    if (Array.isArray(key) && key[0]) {
      return key[0];
    }
    return null;
  }

  private sanitizeHeaders(
    headers: Record<string, string | string[] | undefined>,
  ): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      const lower = key.toLowerCase();
      if (
        lower.includes('authorization') ||
        lower.includes('secret') ||
        lower.includes('signature')
      ) {
        continue;
      }
      if (typeof value === 'string') {
        result[key] = value;
      } else if (Array.isArray(value) && value[0]) {
        result[key] = value[0];
      }
    }
    return result;
  }

  private indexEventAsync(
    event: WebhookEvent,
    provider: string,
  ): void {
    void this.searchRepository.indexEvent({
      eventId: event.id,
      endpointId: event.endpointId,
      provider: provider as WebhookProvider,
      receivedAt: event.receivedAt,
      rawBody: Buffer.from(event.rawBody),
    });
  }
}
