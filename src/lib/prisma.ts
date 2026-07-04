import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

export const prisma = new PrismaClient({
  log:
    process.env.NODE_ENV === 'development'
      ? [{ emit: 'event', level: 'query' }]
      : [],
});

prisma.$connect().catch((err: unknown) => {
  logger.error('Failed to connect to database', { err });
});
