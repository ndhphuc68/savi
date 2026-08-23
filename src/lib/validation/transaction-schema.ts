import { z } from 'zod';

export const transactionFormSchema = z.object({
  accountId: z.string().min(1, 'Account is required'),
  categoryId: z.string().min(1, 'Category is required'),
  amount: z.coerce.number().refine((n) => n !== 0, 'Amount cannot be zero'),
  note: z.string().optional(),
});

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
