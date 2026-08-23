import { randomUUID } from 'expo-crypto';

import {
  getTransactionBalanceDelta,
  getTransactionUpdateDelta,
  type TransactionType,
} from './balance';
import { sqliteDb } from '../db/client';
import { DomainError } from './errors';

export type { TransactionType } from './balance';

export type TransactionInput = {
  accountId: string;
  categoryId: string;
  type: TransactionType;
  amount: number;
  date: Date;
  note?: string;
};

export type Transaction = Omit<TransactionInput, 'note'> & {
  id: string;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type AccountRow = {
  id: string;
  balance: number;
  openingBalanceDate: number;
};

type CategoryRow = {
  id: string;
  type: TransactionType;
  archivedAt: number | null;
};

type TransactionRow = {
  id: string;
  accountId: string;
  categoryId: string;
  type: TransactionType;
  amount: number;
  date: number;
  note: string | null;
  createdAt: number;
  updatedAt: number;
};

function findAccount(id: string): AccountRow | null {
  return sqliteDb.getFirstSync<AccountRow>(
    'SELECT id, balance, opening_balance_date AS openingBalanceDate FROM accounts WHERE id = ?',
    [id]
  );
}

function requireAccount(id: string): AccountRow {
  const account = findAccount(id);
  if (!account) throw new DomainError('ACCOUNT_NOT_FOUND');
  return account;
}

function findCategory(id: string): CategoryRow | null {
  return sqliteDb.getFirstSync<CategoryRow>(
    'SELECT id, type, archived_at AS archivedAt FROM categories WHERE id = ?',
    [id]
  );
}

function requireUsableCategory(id: string, type: TransactionType): CategoryRow {
  const category = findCategory(id);
  if (!category) throw new DomainError('CATEGORY_NOT_FOUND');
  if (category.archivedAt !== null) throw new DomainError('CATEGORY_ARCHIVED');
  if (category.type !== type) throw new DomainError('CATEGORY_TYPE_MISMATCH');
  return category;
}

function findTransaction(id: string): Transaction | null {
  const row = sqliteDb.getFirstSync<TransactionRow>(
    `SELECT
      id,
      account_id AS accountId,
      category_id AS categoryId,
      type,
      amount,
      date,
      note,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM transactions
    WHERE id = ?`,
    [id]
  );

  return row ? rowToTransaction(row) : null;
}

function requireTransaction(id: string): Transaction {
  const transaction = findTransaction(id);
  if (!transaction) throw new DomainError('TRANSACTION_NOT_FOUND');
  return transaction;
}

function rowToTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    accountId: row.accountId,
    categoryId: row.categoryId,
    type: row.type,
    amount: row.amount,
    date: new Date(row.date),
    note: row.note,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

function validateInput(input: TransactionInput) {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
    throw new DomainError('INVALID_AMOUNT');
  }
  if (input.type !== 'income' && input.type !== 'expense') {
    throw new DomainError('INVALID_TRANSACTION_TYPE');
  }
  if (!(input.date instanceof Date) || !Number.isFinite(input.date.getTime())) {
    throw new DomainError('INVALID_DATE');
  }
}

function applyBalanceDelta(accountId: string, delta: number) {
  if (delta === 0) return;

  sqliteDb.runSync('UPDATE accounts SET balance = balance + ? WHERE id = ?', [delta, accountId]);
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  validateInput(input);

  let created: Transaction | undefined;
  sqliteDb.withTransactionSync(() => {
    const account = requireAccount(input.accountId);
    requireUsableCategory(input.categoryId, input.type);

    const now = new Date();
    const id = randomUUID();
    created = {
      id,
      accountId: input.accountId,
      categoryId: input.categoryId,
      type: input.type,
      amount: input.amount,
      date: input.date,
      note: input.note ?? null,
      createdAt: now,
      updatedAt: now,
    };
    sqliteDb.runSync(
      `INSERT INTO transactions
        (id, account_id, category_id, type, amount, note, date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        created.id,
        created.accountId,
        created.categoryId,
        created.type,
        created.amount,
        created.note,
        created.date.getTime(),
        created.createdAt.getTime(),
        created.updatedAt.getTime(),
      ]
    );
    applyBalanceDelta(
      account.id,
      getTransactionBalanceDelta(created, new Date(account.openingBalanceDate))
    );
  });

  if (!created) throw new Error('Transaction was not created.');
  return created;
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  validateInput(input);

  let updated: Transaction | undefined;
  sqliteDb.withTransactionSync(() => {
    const previous = requireTransaction(id);
    const previousAccount = requireAccount(previous.accountId);
    const nextAccount = requireAccount(input.accountId);
    requireUsableCategory(input.categoryId, input.type);

    updated = {
      ...previous,
      accountId: input.accountId,
      categoryId: input.categoryId,
      type: input.type,
      amount: input.amount,
      date: input.date,
      note: input.note ?? null,
      updatedAt: new Date(),
    };
    sqliteDb.runSync(
      `UPDATE transactions
       SET account_id = ?, category_id = ?, type = ?, amount = ?, note = ?, date = ?, updated_at = ?
       WHERE id = ?`,
      [
        updated.accountId,
        updated.categoryId,
        updated.type,
        updated.amount,
        updated.note,
        updated.date.getTime(),
        updated.updatedAt.getTime(),
        id,
      ]
    );

    if (previous.accountId === updated.accountId) {
      applyBalanceDelta(
        nextAccount.id,
        getTransactionUpdateDelta(previous, updated, new Date(nextAccount.openingBalanceDate))
      );
      return;
    }

    applyBalanceDelta(
      previousAccount.id,
      -getTransactionBalanceDelta(previous, new Date(previousAccount.openingBalanceDate))
    );
    applyBalanceDelta(
      nextAccount.id,
      getTransactionBalanceDelta(updated, new Date(nextAccount.openingBalanceDate))
    );
  });

  if (!updated) throw new Error('Transaction was not updated.');
  return updated;
}

export async function deleteTransaction(id: string): Promise<void> {
  sqliteDb.withTransactionSync(() => {
    const transaction = requireTransaction(id);
    const account = requireAccount(transaction.accountId);

    sqliteDb.runSync('DELETE FROM transactions WHERE id = ?', [id]);
    applyBalanceDelta(
      account.id,
      -getTransactionBalanceDelta(transaction, new Date(account.openingBalanceDate))
    );
  });
}
