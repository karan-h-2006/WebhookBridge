import { DeliveryAttempt } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface CreateDeliveryAttemptInput {
  eventId: string;
  attemptNumber: number;
  statusCode?: number | null;
  responseBody?: string | null;
  error?: string | null;
}

const MAX_RESPONSE_BODY_LENGTH = 4096;

export class DeliveryRepository {
  async createAttempt(
    data: CreateDeliveryAttemptInput,
  ): Promise<DeliveryAttempt> {
    const responseBody = data.responseBody
      ? data.responseBody.slice(0, MAX_RESPONSE_BODY_LENGTH)
      : null;

    return prisma.deliveryAttempt.create({
      data: {
        eventId: data.eventId,
        attemptNumber: data.attemptNumber,
        statusCode: data.statusCode,
        responseBody,
        error: data.error,
      },
    });
  }

  async findByEventId(eventId: string): Promise<DeliveryAttempt[]> {
    return prisma.deliveryAttempt.findMany({
      where: { eventId },
      orderBy: { attemptNumber: 'asc' },
    });
  }
}
