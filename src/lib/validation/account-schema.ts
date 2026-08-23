import { z } from 'zod';

export const accountFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  balance: z.coerce.number().default(0),
  currency: z.string().min(1).default('VND'),
});

export type AccountFormValues = z.infer<typeof accountFormSchema>;
