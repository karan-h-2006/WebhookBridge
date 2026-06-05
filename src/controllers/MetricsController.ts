import { Request, Response, NextFunction } from 'express';
import { getMetrics } from '../lib/metrics';

export class MetricsController {
  static async get(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
      res.send(await getMetrics());
    } catch (err) {
      next(err);
    }
  }
}
