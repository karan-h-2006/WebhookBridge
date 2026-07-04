import { Prisma, WebhookEndpoint, WebhookProvider } from '@prisma/client';
import { prisma } from '../lib/prisma';

export interface CreateEndpointInput {
  name: string;
  path: string;
  provider: WebhookProvider;
  secret: string;
  targetUrl: string;
  signatureHeader?: string | null;
  enabled?: boolean;
}

export interface UpdateEndpointInput {
  name?: string;
  path?: string;
  provider?: WebhookProvider;
  secret?: string;
  targetUrl?: string;
  signatureHeader?: string | null;
  enabled?: boolean;
}

export class EndpointRepository {
  async findById(id: string): Promise<WebhookEndpoint | null> {
    return prisma.webhookEndpoint.findUnique({ where: { id } });
  }

  async findByPath(path: string): Promise<WebhookEndpoint | null> {
    return prisma.webhookEndpoint.findUnique({ where: { path } });
  }

  async findAll(): Promise<WebhookEndpoint[]> {
    return prisma.webhookEndpoint.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async create(data: CreateEndpointInput): Promise<WebhookEndpoint> {
    return prisma.webhookEndpoint.create({ data });
  }

  async update(
    id: string,
    data: UpdateEndpointInput,
  ): Promise<WebhookEndpoint> {
    return prisma.webhookEndpoint.update({ where: { id }, data });
  }

  async delete(id: string): Promise<WebhookEndpoint> {
    return prisma.webhookEndpoint.delete({ where: { id } });
  }

  async pathExists(path: string, excludeId?: string): Promise<boolean> {
    const existing = await prisma.webhookEndpoint.findUnique({
      where: { path },
    });
    if (!existing) return false;
    return excludeId ? existing.id !== excludeId : true;
  }

  async count(): Promise<number> {
    return prisma.webhookEndpoint.count();
  }
}

export type { WebhookEndpoint, WebhookProvider, Prisma };
