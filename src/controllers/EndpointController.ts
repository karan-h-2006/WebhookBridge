import { Request, Response, NextFunction } from 'express';
import { EndpointService } from '../services/EndpointService';
import {
  createEndpointSchema,
  endpointIdParamSchema,
  updateEndpointSchema,
} from '../validators/endpointSchemas';

const endpointService = new EndpointService();

export class EndpointController {
  static async list(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const endpoints = await endpointService.list();
      res.json({ success: true, data: endpoints });
    } catch (err) {
      next(err);
    }
  }

  static async get(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = endpointIdParamSchema.parse(req.params);
      const endpoint = await endpointService.getById(id);
      res.json({ success: true, data: endpoint });
    } catch (err) {
      next(err);
    }
  }

  static async create(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const body = createEndpointSchema.parse(req.body);
      const endpoint = await endpointService.create(body);
      res.status(201).json({ success: true, data: endpoint });
    } catch (err) {
      next(err);
    }
  }

  static async update(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = endpointIdParamSchema.parse(req.params);
      const body = updateEndpointSchema.parse(req.body);
      const endpoint = await endpointService.update(id, body);
      res.json({ success: true, data: endpoint });
    } catch (err) {
      next(err);
    }
  }

  static async remove(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = endpointIdParamSchema.parse(req.params);
      await endpointService.delete(id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
}
