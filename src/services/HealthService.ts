import { prisma } from '../lib/prisma';
import { pingRedis } from '../lib/redis';
import { pingElasticsearch } from '../lib/elasticsearch';
import { config } from '../config';

export interface HealthCheckResult {
  status: 'ok' | 'degraded';
  uptime: number;
  environment: string;
  timestamp: string;
  checks: {
    postgres: boolean;
    redis: boolean;
    elasticsearch: boolean;
  };
}

export class HealthService {
  async check(): Promise<HealthCheckResult> {
    const [postgres, redisOk, elasticsearch] = await Promise.all([
      this.checkPostgres(),
      pingRedis(),
      pingElasticsearch(),
    ]);

    const coreHealthy = postgres && redisOk;
    const status: 'ok' | 'degraded' =
      coreHealthy && elasticsearch ? 'ok' : 'degraded';

    return {
      status,
      uptime: process.uptime(),
      environment: config.NODE_ENV,
      timestamp: new Date().toISOString(),
      checks: {
        postgres,
        redis: redisOk,
        elasticsearch,
      },
    };
  }

  private async checkPostgres(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
