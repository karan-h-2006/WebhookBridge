import express, { Express } from 'express';
import helmet from 'helmet';
import routes from './routes';
import { requestContextMiddleware } from './middleware/requestContext';
import { metricsMiddleware } from './middleware/metricsMiddleware';
import { errorHandler } from './middleware/errorHandler';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(requestContextMiddleware);
  app.use(metricsMiddleware);

  app.use(routes);

  app.use(errorHandler);

  return app;
}
