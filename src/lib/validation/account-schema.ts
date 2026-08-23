import { z } from 'zod';

export const accountFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  // `balance` is stored as an integer in the smallest currency unit (see
  // schema.ts), so it must reject fractional input ("10.5") and absurdly
  // large input ("1e21") instead of silently coercing them.
  balance: z.coerce
    .number()
    .nonnegative('Balance cannot be negative')
    .int('Balance must be a whole number')
    .max(Number.MAX_SAFE_INTEGER, 'Balance is too large')
    .finite('Balance must be finite')
    .default(0),
  currency: z.string().min(1).default('VND'),
});

export type AccountFormInput = z.input<typeof accountFormSchema>;
export type AccountFormOutput = z.output<typeof accountFormSchema>;
export type AccountFormValues = AccountFormOutput;
