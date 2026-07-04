import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.uuid(),
});

export const searchEventsQuerySchema = z.object({
  query: z.string().optional(),
  endpointId: z.uuid().optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
