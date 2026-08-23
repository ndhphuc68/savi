import { describe, expect, it } from '@jest/globals';

import {
  calculateCurrentBalance,
  getTransactionBalanceDelta,
  getTransactionUpdateDelta,
  type Transaction,
} from '@/domain/balance';

const openingBalanceDate = new Date('2026-08-10T00:00:00.000Z');

describe('balance rules', () => {
  it('adds income and subtracts expense transactions on or after the opening date', () => {
    const transactions: Transaction[] = [
      { amount: 2_000_000, type: 'income', date: new Date('2026-08-10T09:00:00.000Z') },
      { amount: 750_000, type: 'expense', date: new Date('2026-08-11T09:00:00.000Z') },
    ];

    expect(calculateCurrentBalance(10_000_000, openingBalanceDate, transactions)).toBe(
      11_250_000
    );
  });

  it('does not apply a transaction before the opening date', () => {
    expect(
      calculateCurrentBalance(10_000_000, openingBalanceDate, [
        { amount: 1_000_000, type: 'expense', date: new Date('2026-08-05T00:00:00.000Z') },
      ])
    ).toBe(10_000_000);
  });

  it('includes a late-entered transaction when its effective date is after opening', () => {
    const lateEnteredTransaction: Transaction = {
      amount: 1_000_000,
      type: 'expense',
      date: new Date('2026-08-12T00:00:00.000Z'),
    };

    expect(calculateCurrentBalance(10_000_000, openingBalanceDate, [lateEnteredTransaction])).toBe(
      9_000_000
    );
  });

  it('returns the signed balance delta for an effective transaction', () => {
    expect(getTransactionBalanceDelta({
      amount: 1_000_000,
      type: 'income',
      date: new Date('2026-08-10T00:00:00.000Z'),
    }, openingBalanceDate)).toBe(1_000_000);
    expect(getTransactionBalanceDelta({
      amount: 1_000_000,
      type: 'expense',
      date: new Date('2026-08-10T00:00:00.000Z'),
    }, openingBalanceDate)).toBe(-1_000_000);
  });

  it('returns zero for a transaction before the opening date', () => {
    expect(getTransactionBalanceDelta({
      amount: 1_000_000,
      type: 'income',
      date: new Date('2026-08-09T23:59:59.999Z'),
    }, openingBalanceDate)).toBe(0);
  });

  it('calculates an update as the new effective delta minus the old effective delta', () => {
    const previous: Transaction = {
      amount: 1_000_000,
      type: 'income',
      date: new Date('2026-08-11T00:00:00.000Z'),
    };
    const next: Transaction = {
      amount: 1_500_000,
      type: 'expense',
      date: new Date('2026-08-11T00:00:00.000Z'),
    };

    expect(getTransactionUpdateDelta(previous, next, openingBalanceDate)).toBe(-2_500_000);
  });

  it('reverses a transaction delta when the transaction is deleted', () => {
    const transaction: Transaction = {
      amount: 1_250_000,
      type: 'expense',
      date: new Date('2026-08-12T00:00:00.000Z'),
    };

    expect(-getTransactionBalanceDelta(transaction, openingBalanceDate)).toBe(1_250_000);
  });
});
