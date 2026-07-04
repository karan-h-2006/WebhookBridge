import { Client } from '@elastic/elasticsearch';
import { config } from '../config';
import { logger } from './logger';

export const esClient = new Client({
  node: config.ELASTICSEARCH_URL,
});

export const WEBHOOK_EVENTS_INDEX = 'webhook-events';

export async function ensureWebhookEventsIndex(): Promise<void> {
  const exists = await esClient.indices.exists({ index: WEBHOOK_EVENTS_INDEX });
  if (exists) {
    return;
  }

  await esClient.indices.create({
    index: WEBHOOK_EVENTS_INDEX,
    mappings: {
      properties: {
        eventId: { type: 'keyword' },
        endpointId: { type: 'keyword' },
        provider: { type: 'keyword' },
        receivedAt: { type: 'date' },
        bodySize: { type: 'integer' },
        payloadText: { type: 'text' },
        payloadJson: { type: 'object', enabled: false },
      },
    },
  });

  logger.info('Created Elasticsearch index', { index: WEBHOOK_EVENTS_INDEX });
}

export async function pingElasticsearch(): Promise<boolean> {
  try {
    const health = await esClient.cluster.health();
    return health.status !== 'red';
  } catch {
    return false;
  }
}
