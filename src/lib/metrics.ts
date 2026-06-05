import client from 'prom-client';
import { config } from '../config';

client.collectDefaultMetrics({ register: client.register });

export const webhookReceivedTotal = new client.Counter({
  name: 'webhook_received_total',
  help: 'Total webhooks received',
  labelNames: ['endpoint_id', 'provider'] as const,
});

export const webhookVerifiedTotal = new client.Counter({
  name: 'webhook_verified_total',
  help: 'Total webhooks verified successfully',
  labelNames: ['endpoint_id', 'provider', 'success'] as const,
});

export const deliveryAttemptsTotal = new client.Counter({
  name: 'delivery_attempts_total',
  help: 'Total delivery attempts to target URLs',
  labelNames: ['event_id', 'success'] as const,
});

export const deliveryFailuresTotal = new client.Counter({
  name: 'delivery_failures_total',
  help: 'Total delivery failures after all retries',
  labelNames: ['event_id'] as const,
});

export const deliveryDurationSeconds = new client.Histogram({
  name: 'delivery_duration_seconds',
  help: 'Duration of delivery attempts in seconds',
  labelNames: ['event_id'] as const,
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30],
});

export const esIndexFailuresTotal = new client.Counter({
  name: 'es_index_failures_total',
  help: 'Total Elasticsearch indexing failures',
});

export const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

export async function getMetrics(): Promise<string> {
  return client.register.metrics();
}

export const metricsPath = config.METRICS_PATH;
