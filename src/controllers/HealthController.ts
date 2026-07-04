import { Request, Response, NextFunction } from 'express';
import { HealthService } from '../services/HealthService';

const healthService = new HealthService();

export class HealthController {
  static async check(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await healthService.check();
      const statusCode = result.status === 'ok' ? 200 : 503;
      res.status(statusCode).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}
