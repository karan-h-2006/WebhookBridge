import { z } from 'zod';

export const webhookEndpointIdParamSchema = z.object({
  endpointId: z.uuid(),
});

export type WebhookEndpointIdParam = z.infer<
  typeof webhookEndpointIdParamSchema
>;
