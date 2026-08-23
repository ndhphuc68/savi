import { z } from 'zod';

export const transactionFormSchema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  categoryId: z.string().min(1, 'Category is required'),
  type: z.enum(['income', 'expense'], {
    error: 'Transaction type is required',
  }),
  // `amount` is stored as an integer in the smallest currency unit (see
  // schema.ts), so it must reject fractional input ("10.5") and absurdly
  // large input ("1e21") instead of silently coercing them.
  amount: z.coerce
    .number()
    .positive('Amount must be greater than zero')
    .int('Amount must be a whole number')
    .max(Number.MAX_SAFE_INTEGER, 'Amount is too large')
    .finite('Amount must be finite'),
  date: z.date({ error: 'Date is required' }),
  note: z.string().trim().optional(),
});

export type TransactionFormInput = z.input<typeof transactionFormSchema>;
export type TransactionFormOutput = z.output<typeof transactionFormSchema>;
export type TransactionFormValues = TransactionFormOutput;
