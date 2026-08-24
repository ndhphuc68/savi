import { describe, expect, it } from '@jest/globals';

import { createUtcDate } from '@/lib/date/utc';
import { formatVnd } from '@/lib/format/currency';
import { accountFormSchema } from '@/lib/validation/account-schema';
import { transactionFormSchema } from '@/lib/validation/transaction-schema';

const validTransaction = {
  accountId: 'account-1',
  categoryId: 'category-1',
  type: 'expense' as const,
  amount: '1000000',
  date: createUtcDate(2026, 8, 24),
  note: '  Groceries  ',
};

describe('finance schemas', () => {
  it('coerces a valid transaction amount and trims its note', () => {
    expect(transactionFormSchema.parse(validTransaction)).toEqual({
      ...validTransaction,
      amount: 1_000_000,
      note: 'Groceries',
    });
  });

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['fractional', 1.5],
    ['unsafe-large', Number.MAX_SAFE_INTEGER + 1],
  ])('rejects a %s transaction amount', (_name, amount) => {
    expect(() => transactionFormSchema.parse({ ...validTransaction, amount })).toThrow();
  });

  it('rejects a transaction without a type, category, or date', () => {
    expect(() =>
      transactionFormSchema.parse({
        accountId: 'account-1',
        amount: 1_000_000,
        note: '',
      })
    ).toThrow();
  });

  it('rejects a transaction with an unsupported type', () => {
    expect(() => transactionFormSchema.parse({ ...validTransaction, type: 'transfer' })).toThrow();
  });

  it('allows a zero opening balance but rejects invalid non-zero balances', () => {
    expect(accountFormSchema.parse({ name: 'Main account' }).balance).toBe(0);
    for (const balance of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => accountFormSchema.parse({ name: 'Main account', balance })).toThrow();
    }
  });

  it('formats VND with grouping and readable signed symbols', () => {
    expect(formatVnd(1_000_000, { signed: true })).toBe('+1.000.000 ₫');
    expect(formatVnd(-1_000_000, { signed: true })).toBe('−1.000.000 ₫');
    expect(formatVnd(1_000_000)).toBe('1.000.000 ₫');
  });
});
