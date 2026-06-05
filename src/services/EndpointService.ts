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

export class EndpointService {
  constructor(
    private readonly endpointRepository = new EndpointRepository(),
  ) {}

  async list(): Promise<WebhookEndpoint[]> {
    return this.endpointRepository.findAll();
  }

  async getById(id: string): Promise<WebhookEndpoint> {
    const endpoint = await this.endpointRepository.findById(id);
    if (!endpoint) {
      throw new AppError(
        ErrorCodes.NOT_FOUND,
        'Webhook endpoint not found',
        404,
      );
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

    return this.endpointRepository.update(id, input);
  }

  async delete(id: string): Promise<void> {
    await this.getById(id);
    await this.endpointRepository.delete(id);
  }
}
