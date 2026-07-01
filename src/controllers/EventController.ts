import { Request, Response, NextFunction } from 'express';
import { EventSearchService } from '../services/EventSearchService';
import {
  eventIdParamSchema,
  searchEventsQuerySchema,
} from '../validators/eventSchemas';
import { redisSubscriber } from '../lib/redis';
import { logger } from '../lib/logger';

const eventSearchService = new EventSearchService();

export class EventController {
  static async search(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = searchEventsQuerySchema.parse(req.query);
      const result = await eventSearchService.search(query);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  static async getById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = eventIdParamSchema.parse(req.params);
      const event = await eventSearchService.getById(id);
      res.json({ success: true, data: event });
    } catch (err) {
      next(err);
    }
  }

  static async replay(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = eventIdParamSchema.parse(req.params);
      const result = await eventSearchService.replay(id);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  static stream(req: Request, res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const listener = (channel: string, message: string) => {
      if (channel === 'events:delivery') {
        res.write(`data: ${message}\n\n`);
      }
    };

    redisSubscriber.subscribe('events:delivery', (err) => {
      if (err) {
        logger.error('Failed to subscribe to events:delivery', { error: err });
      }
    });

    redisSubscriber.on('message', listener);

    req.on('close', () => {
      redisSubscriber.off('message', listener);
    });
  }
}
