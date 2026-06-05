import { DeadLetter, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface CreateDeadLetterInput {
  eventId: string;
  reason: string;
  payload: Prisma.InputJsonValue;
}

export class DeadLetterRepository {
  async create(data: CreateDeadLetterInput): Promise<DeadLetter> {
    return prisma.deadLetter.create({ data });
  }

  async findByEventId(eventId: string): Promise<DeadLetter | null> {
    return prisma.deadLetter.findUnique({ where: { eventId } });
  }
}
