export type TransactionType = 'income' | 'expense';

export type Transaction = {
  amount: number;
  type: TransactionType;
  date: Date;
};

export function getTransactionBalanceDelta(
  transaction: Transaction,
  openingBalanceDate: Date
): number {
  if (transaction.date.getTime() < openingBalanceDate.getTime()) {
    return 0;
  }

  return transaction.type === 'income' ? transaction.amount : -transaction.amount;
}

export function calculateCurrentBalance(
  openingBalance: number,
  openingBalanceDate: Date,
  transactions: ReadonlyArray<Transaction>
): number {
  return transactions.reduce(
    (balance, transaction) =>
      balance + getTransactionBalanceDelta(transaction, openingBalanceDate),
    openingBalance
  );
}

export function getTransactionUpdateDelta(
  previous: Transaction,
  next: Transaction,
  openingBalanceDate: Date
): number {
  return (
    getTransactionBalanceDelta(next, openingBalanceDate) -
    getTransactionBalanceDelta(previous, openingBalanceDate)
  );
}
