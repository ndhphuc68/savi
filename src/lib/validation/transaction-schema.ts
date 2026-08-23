import { z } from 'zod';

export const transactionFormSchema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  categoryId: z.string().min(1, 'Category is required'),
  // `amount` is stored as an integer in the smallest currency unit (see
  // schema.ts), so it must reject fractional input ("10.5") and absurdly
  // large input ("1e21") instead of silently coercing them.
  amount: z.coerce
    .number()
    .int('Amount must be a whole number')
    .max(Number.MAX_SAFE_INTEGER, 'Amount is too large')
    .refine((n) => n !== 0, 'Amount cannot be zero'),
  note: z.string().optional(),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
