import { NextFunction, Request, Response } from 'express';
import { httpRequestDurationSeconds } from '../lib/metrics';

export function metricsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationNs = process.hrtime.bigint() - start;
    const durationSec = Number(durationNs) / 1e9;
    const route = req.route?.path ?? req.path;

    httpRequestDurationSeconds
      .labels(req.method, route, String(res.statusCode))
      .observe(durationSec);
  });

  next();
}
