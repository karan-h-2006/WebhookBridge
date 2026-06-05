import { z } from 'zod';

export const webhookProviderSchema = z.enum([
  'stripe',
  'github',
  'twilio',
  'generic',
]);

export const createEndpointSchema = z.object({
  name: z.string().min(1).max(255),
  path: z
    .string()
    .min(1)
    .max(255)
    .regex(/^\//, 'Path must start with /'),
  provider: webhookProviderSchema,
  secret: z.string().min(1),
  targetUrl: z.url(),
  signatureHeader: z.string().min(1).optional().nullable(),
  enabled: z.boolean().optional().default(true),
});

export const updateEndpointSchema = createEndpointSchema.partial();

export const endpointIdParamSchema = z.object({
  id: z.uuid(),
});

export type CreateEndpointDto = z.infer<typeof createEndpointSchema>;
export type UpdateEndpointDto = z.infer<typeof updateEndpointSchema>;
