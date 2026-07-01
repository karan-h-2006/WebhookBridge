import { WebhookEndpoint } from '@prisma/client';
import { AppError, ErrorCodes } from '../errors/AppError';
import {
  CreateEndpointInput,
  EndpointRepository,
  UpdateEndpointInput,
} from '../repositories/EndpointRepository';
import {
  CreateEndpointDto,
  UpdateEndpointDto,
} from '../validators/endpointSchemas';
import { redis } from '../lib/redis';
import { logger } from '../lib/logger';

export class EndpointService {
  constructor(
    private readonly endpointRepository = new EndpointRepository(),
  ) {}

  async list(): Promise<WebhookEndpoint[]> {
    return this.endpointRepository.findAll();
  }

  async getById(id: string): Promise<WebhookEndpoint> {
    const cacheKey = `endpoint:${id}`;
    try {
      const cached = await redis.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        parsed.createdAt = new Date(parsed.createdAt);
        parsed.updatedAt = new Date(parsed.updatedAt);
        return parsed as WebhookEndpoint;
      }
    } catch (err) {
      logger.error('Redis get error in EndpointService', { error: err });
    }

    const endpoint = await this.endpointRepository.findById(id);
    if (!endpoint) {
      throw new AppError(
        ErrorCodes.NOT_FOUND,
        'Webhook endpoint not found',
        404,
      );
    }

    try {
      await redis.setex(cacheKey, 300, JSON.stringify(endpoint));
    } catch (err) {
      logger.error('Redis set error in EndpointService', { error: err });
    }

    return endpoint;
  }

  async create(dto: CreateEndpointDto): Promise<WebhookEndpoint> {
    if (await this.endpointRepository.pathExists(dto.path)) {
      throw new AppError(
        ErrorCodes.CONFLICT,
        'An endpoint with this path already exists',
        409,
      );
    }

    const input: CreateEndpointInput = {
      name: dto.name,
      path: dto.path,
      provider: dto.provider,
      secret: dto.secret,
      targetUrl: dto.targetUrl,
      signatureHeader: dto.signatureHeader,
      enabled: dto.enabled,
    };

    return this.endpointRepository.create(input);
  }

  async update(id: string, dto: UpdateEndpointDto): Promise<WebhookEndpoint> {
    await this.getById(id);

    if (dto.path && (await this.endpointRepository.pathExists(dto.path, id))) {
      throw new AppError(
        ErrorCodes.CONFLICT,
        'An endpoint with this path already exists',
        409,
      );
    }

    const input: UpdateEndpointInput = {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.path !== undefined && { path: dto.path }),
      ...(dto.provider !== undefined && { provider: dto.provider }),
      ...(dto.secret !== undefined && { secret: dto.secret }),
      ...(dto.targetUrl !== undefined && { targetUrl: dto.targetUrl }),
      ...(dto.signatureHeader !== undefined && {
        signatureHeader: dto.signatureHeader,
      }),
      ...(dto.enabled !== undefined && { enabled: dto.enabled }),
    };

    const updated = await this.endpointRepository.update(id, input);
    try {
      await redis.del(`endpoint:${id}`);
    } catch (err) {
      logger.error('Redis del error in EndpointService', { error: err });
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.getById(id);
    await this.endpointRepository.delete(id);
    try {
      await redis.del(`endpoint:${id}`);
    } catch (err) {
      logger.error('Redis del error in EndpointService', { error: err });
    }
  }
}
