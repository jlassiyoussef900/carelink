import { z } from 'zod';

export const secretaryIdSchema = z.uuid();

export const addSecretarySchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email()),
});
export type AddSecretary = z.infer<typeof addSecretarySchema>;
