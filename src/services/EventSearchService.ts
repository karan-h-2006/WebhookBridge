import { AppError, ErrorCodes } from '../errors/AppError';
import { EventRepository } from '../repositories/EventRepository';
import { SearchRepository } from '../repositories/SearchRepository';
import { enqueueDelivery } from '../workers/deliveryQueue';
import { SearchEventsQuery } from '../validators/eventSchemas';

export class EventSearchService {
  constructor(
    private readonly searchRepository = new SearchRepository(),
    private readonly eventRepository = new EventRepository(),
  ) {}

  async search(query: SearchEventsQuery) {
    const result = await this.searchRepository.search({
      query: query.query,
      endpointId: query.endpointId,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: query.page,
      pageSize: query.pageSize,
    });

    return {
      items: result.hits,
      total: result.total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async getById(id: string) {
    const event = await this.eventRepository.findByIdWithRelations(id);
    if (!event) {
      throw new AppError(ErrorCodes.NOT_FOUND, 'Event not found', 404);
    }

    return {
      ...event,
      rawBody: Buffer.from(event.rawBody).toString('base64'),
    };
  }

  async replay(id: string): Promise<{ eventId: string; queued: true }> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new AppError(ErrorCodes.NOT_FOUND, 'Event not found', 404);
    }

    await enqueueDelivery(event.id);
    await this.eventRepository.updateStatus(event.id, 'queued');

    return { eventId: event.id, queued: true };
  }
}
