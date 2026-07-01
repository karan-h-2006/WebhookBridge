import Redis, { RedisOptions } from 'ioredis';
import { config } from '../config';
import { logger } from './logger';

export function getRedisConnectionOptions(): RedisOptions {
  const parsed = new URL(config.REDIS_URL);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    password: parsed.password || undefined,
    username: parsed.username || undefined,
    tls: parsed.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null,
  };
}

export const redisConnection = getRedisConnectionOptions();

export const redis = new Redis(redisConnection);
export const redisSubscriber = new Redis(redisConnection);

redis.on('error', (err) => {
  logger.error('Redis connection error', { message: err.message });
});

redisSubscriber.on('error', (err) => {
  logger.error('Redis subscriber connection error', { message: err.message });
});

export async function pingRedis(): Promise<boolean> {
  try {
    const result = await redis.ping();
    return result === 'PONG';
  } catch {
    return false;
  }
}
