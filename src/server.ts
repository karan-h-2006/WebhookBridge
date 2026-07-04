import { createApp } from './app';
import { config } from './config';
import { logger } from './lib/logger';
import { ensureWebhookEventsIndex } from './lib/elasticsearch';

async function bootstrap(): Promise<void> {
  try {
    await ensureWebhookEventsIndex();
  } catch (err) {
    logger.warn('Elasticsearch index setup skipped at startup', { err });
  }

  const app = createApp();

  app.listen(config.PORT, () => {
    logger.info('WebhookBridge server started', {
      port: config.PORT,
      env: config.NODE_ENV,
    });
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { err });
  process.exit(1);
});
