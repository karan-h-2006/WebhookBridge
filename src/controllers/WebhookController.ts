import { Request, Response, NextFunction } from 'express';
import { getRequestId } from '../middleware/requestContext';
import { WebhookIngestService } from '../services/WebhookIngestService';
import { webhookEndpointIdParamSchema } from '../validators/webhookSchemas';

const webhookIngestService = new WebhookIngestService();

export class WebhookController {
  static async receive(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { endpointId } = webhookEndpointIdParamSchema.parse(req.params);
      const rawBody = req.body as Buffer;

      if (!Buffer.isBuffer(rawBody) || rawBody.length === 0) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Request body is required',
          },
        });
        return;
      }

      const result = await webhookIngestService.ingest({
        endpointId,
        rawBody,
        headers: req.headers as Record<string, string | string[] | undefined>,
        requestId: getRequestId() ?? 'unknown',
      });

      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
}
