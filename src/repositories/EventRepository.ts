import {
  Prisma,
  WebhookEvent,
  WebhookEventStatus,
} from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface CreateEventInput {
  endpointId: string;
  requestId: string;
  headers: Prisma.InputJsonValue;
  rawBody: Buffer;
  verified: boolean;
  idempotencyKey?: string | null;
  status?: WebhookEventStatus;
}

export class EventRepository {
  async create(data: CreateEventInput): Promise<WebhookEvent> {
    return prisma.webhookEvent.create({
      data: {
        endpointId: data.endpointId,
        requestId: data.requestId,
        headers: data.headers,
        rawBody: new Uint8Array(data.rawBody),
        verified: data.verified,
        idempotencyKey: data.idempotencyKey,
        status: data.status ?? 'received',
      },
    });
  }

  async findById(id: string): Promise<WebhookEvent | null> {
    return prisma.webhookEvent.findUnique({ where: { id } });
  }

  async findByIdWithRelations(id: string) {
    return prisma.webhookEvent.findUnique({
      where: { id },
      include: {
        endpoint: true,
        deliveryAttempts: { orderBy: { attemptNumber: 'asc' } },
        deadLetter: true,
      },
    });
  }

  async updateStatus(
    id: string,
    status: WebhookEventStatus,
  ): Promise<WebhookEvent> {
    return prisma.webhookEvent.update({
      where: { id },
      data: { status },
    });
  }

  async findByIdempotencyKey(
    endpointId: string,
    idempotencyKey: string,
  ): Promise<WebhookEvent | null> {
    return prisma.webhookEvent.findFirst({
      where: { endpointId, idempotencyKey },
      orderBy: { receivedAt: 'desc' },
    });
  }
}
