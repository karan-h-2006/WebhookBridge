import {
  esClient,
  WEBHOOK_EVENTS_INDEX,
  ensureWebhookEventsIndex,
} from '../lib/elasticsearch';
import { esIndexFailuresTotal } from '../lib/metrics';
import { logger } from '../lib/logger';
import { WebhookProvider } from '@prisma/client';

export interface IndexEventInput {
  eventId: string;
  endpointId: string;
  provider: WebhookProvider;
  receivedAt: Date;
  rawBody: Buffer;
}

export interface SearchEventsInput {
  query?: string;
  endpointId?: string;
  from?: Date;
  to?: Date;
  page?: number;
  pageSize?: number;
}

export interface SearchEventHit {
  eventId: string;
  endpointId: string;
  provider: string;
  receivedAt: string;
  bodySize: number;
}

export class SearchRepository {
  async indexEvent(input: IndexEventInput): Promise<void> {
    try {
      await ensureWebhookEventsIndex();

      const payloadText = input.rawBody.toString('utf8');
      let payloadJson: Record<string, unknown> | undefined;
      try {
        payloadJson = JSON.parse(payloadText) as Record<string, unknown>;
      } catch {
        payloadJson = undefined;
      }

      await esClient.index({
        index: WEBHOOK_EVENTS_INDEX,
        id: input.eventId,
        document: {
          eventId: input.eventId,
          endpointId: input.endpointId,
          provider: input.provider,
          receivedAt: input.receivedAt.toISOString(),
          bodySize: input.rawBody.length,
          payloadText: payloadText.slice(0, 32_768),
          ...(payloadJson && { payloadJson }),
        },
      });
    } catch (err) {
      esIndexFailuresTotal.inc();
      logger.error('Failed to index event in Elasticsearch', {
        eventId: input.eventId,
        err,
      });
    }
  }

  async search(input: SearchEventsInput): Promise<{
    hits: SearchEventHit[];
    total: number;
  }> {
    const page = input.page ?? 1;
    const pageSize = Math.min(input.pageSize ?? 20, 100);
    const from = (page - 1) * pageSize;

    const must: object[] = [];

    if (input.endpointId) {
      must.push({ term: { endpointId: input.endpointId } });
    }

    if (input.from || input.to) {
      must.push({
        range: {
          receivedAt: {
            ...(input.from && { gte: input.from.toISOString() }),
            ...(input.to && { lte: input.to.toISOString() }),
          },
        },
      });
    }

    if (input.query?.trim()) {
      must.push({
        multi_match: {
          query: input.query,
          fields: ['payloadText'],
        },
      });
    }

    const result = await esClient.search({
      index: WEBHOOK_EVENTS_INDEX,
      from,
      size: pageSize,
      query:
        must.length > 0
          ? { bool: { must } }
          : { match_all: {} },
    });

    const hits = result.hits.hits.map((hit) => {
      const source = hit._source as SearchEventHit;
      return source;
    });

    const total =
      typeof result.hits.total === 'number'
        ? result.hits.total
        : (result.hits.total?.value ?? 0);

    return { hits, total };
  }
}
