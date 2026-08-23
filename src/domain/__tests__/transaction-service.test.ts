import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from '@/domain/transaction-service';

type SqliteValue = string | number | null | boolean;

type NodeStatement = {
  get: (...params: SqliteValue[]) => unknown;
  run: (...params: SqliteValue[]) => unknown;
};

type NodeDatabase = {
  close: () => void;
  exec: (source: string) => void;
  prepare: (source: string) => NodeStatement;
};

type TestSqliteDatabase = {
  getFirstSync: <Row>(source: string, params?: SqliteValue[]) => Row | null;
  runSync: (source: string, params?: SqliteValue[]) => unknown;
  withTransactionSync: (task: () => void) => void;
};

type TransactionFixture = {
  database: NodeDatabase;
  sqliteDb: TestSqliteDatabase;
};

// Node 24 provides a real in-memory SQLite database, while the thin adapter
// below deliberately matches the synchronous Expo SQLite calls used by the
// service. This keeps domain behavior and transaction rollback real.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (filename: string) => NodeDatabase;
};

let mockSqliteDb: TestSqliteDatabase;
let mockUuid = 0;

jest.mock('@/db/client', () => ({
  get sqliteDb() {
    return mockSqliteDb;
  },
}));

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `generated-transaction-${++mockUuid}`),
}));

const currentSchema = `
CREATE TABLE accounts (
  id text PRIMARY KEY,
  name text NOT NULL,
  balance integer NOT NULL,
  opening_balance integer NOT NULL,
  opening_balance_date integer NOT NULL,
  currency text NOT NULL,
  created_at integer NOT NULL
);
CREATE TABLE categories (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  icon text NOT NULL,
  type text NOT NULL,
  is_system integer NOT NULL,
  archived_at integer
);
CREATE TABLE transactions (
  id text PRIMARY KEY,
  account_id text NOT NULL,
  category_id text NOT NULL,
  type text NOT NULL,
  amount integer NOT NULL,
  note text,
  date integer NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);
`;

function createFixture(): TransactionFixture {
  const database = new DatabaseSync(':memory:');
  database.exec(currentSchema);

  return {
    database,
    sqliteDb: {
      getFirstSync<Row>(source: string, params: SqliteValue[] = []) {
        return (database.prepare(source).get(...params) as Row | undefined) ?? null;
      },
      runSync(source: string, params: SqliteValue[] = []) {
        return database.prepare(source).run(...params);
      },
      withTransactionSync(task: () => void) {
        database.exec('BEGIN IMMEDIATE;');
        try {
          task();
          database.exec('COMMIT;');
        } catch (error) {
          database.exec('ROLLBACK;');
          throw error;
        }
      },
    },
  };
}

const openingBalanceDate = new Date('2026-08-10T00:00:00.000Z');
const afterOpeningDate = new Date('2026-08-11T00:00:00.000Z');
const beforeOpeningDate = new Date('2026-08-09T23:59:59.999Z');

function seedAccount(
  fixture: TransactionFixture,
  {
    id = 'account-1',
    balance = 1_000,
    openingDate = openingBalanceDate,
  }: { id?: string; balance?: number; openingDate?: Date } = {}
) {
  fixture.database
    .prepare(
      'INSERT INTO accounts (id, name, balance, opening_balance, opening_balance_date, currency, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(id, 'Cash', balance, balance, openingDate.getTime(), 'VND', openingDate.getTime());
  return id;
}

function seedCategory(
  fixture: TransactionFixture,
  {
    id = 'category-income',
    type = 'income',
    archivedAt = null,
  }: { id?: string; type?: 'income' | 'expense'; archivedAt?: number | null } = {}
) {
  fixture.database
    .prepare(
      'INSERT INTO categories (id, name, icon, type, is_system, archived_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(id, id, 'wallet', type, 0, archivedAt);
  return id;
}

function seedTransaction(
  fixture: TransactionFixture,
  {
    id = 'transaction-1',
    accountId = 'account-1',
    categoryId = 'category-income',
    type = 'income',
    amount = 100,
    date = afterOpeningDate,
  }: {
    id?: string;
    accountId?: string;
    categoryId?: string;
    type?: 'income' | 'expense';
    amount?: number;
    date?: Date;
  } = {}
) {
  fixture.database
    .prepare(
      'INSERT INTO transactions (id, account_id, category_id, type, amount, note, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      id,
      accountId,
      categoryId,
      type,
      amount,
      null,
      date.getTime(),
      date.getTime(),
      date.getTime()
    );
  return id;
}

function accountBalance(fixture: TransactionFixture, id = 'account-1') {
  return (
    fixture.database.prepare('SELECT balance FROM accounts WHERE id = ?').get(id) as
      | { balance: number }
      | undefined
  )?.balance;
}

function transactionCount(fixture: TransactionFixture) {
  return (
    fixture.database.prepare('SELECT count(*) AS count FROM transactions').get() as { count: number }
  ).count;
}

function transactionRow(fixture: TransactionFixture, id: string) {
  return fixture.database
    .prepare(
      'SELECT account_id AS accountId, category_id AS categoryId, type, amount, note, date FROM transactions WHERE id = ?'
    )
    .get(id) as
    | {
        accountId: string;
        categoryId: string;
        type: 'income' | 'expense';
        amount: number;
        note: string | null;
        date: number;
      }
    | undefined;
}

describe('transaction service', () => {
  let fixture: TransactionFixture;

  beforeEach(() => {
    fixture = createFixture();
    mockSqliteDb = fixture.sqliteDb;
    mockUuid = 0;
  });

  afterEach(() => {
    fixture.database.close();
  });

  it('stores positive income and expense amounts and applies their signs after the opening date', async () => {
    const accountId = seedAccount(fixture);
    const incomeCategoryId = seedCategory(fixture);
    const expenseCategoryId = seedCategory(fixture, { id: 'category-expense', type: 'expense' });

    const income = await createTransaction({
      accountId,
      categoryId: incomeCategoryId,
      type: 'income',
      amount: 250,
      date: afterOpeningDate,
      note: 'Salary',
    });
    const expense = await createTransaction({
      accountId,
      categoryId: expenseCategoryId,
      type: 'expense',
      amount: 75,
      date: afterOpeningDate,
    });

    expect(income).toMatchObject({ amount: 250, type: 'income', note: 'Salary' });
    expect(expense).toMatchObject({ amount: 75, type: 'expense', note: null });
    expect(accountBalance(fixture)).toBe(1_175);
  });

  it('keeps the balance unchanged for a transaction before the opening date', async () => {
    const accountId = seedAccount(fixture);
    const categoryId = seedCategory(fixture, { type: 'expense' });

    await createTransaction({
      accountId,
      categoryId,
      type: 'expense',
      amount: 200,
      date: beforeOpeningDate,
    });

    expect(accountBalance(fixture)).toBe(1_000);
  });

  it('uses new effective delta minus old effective delta when updating amount, type, and date', async () => {
    const accountId = seedAccount(fixture, { balance: 1_100 });
    const incomeCategoryId = seedCategory(fixture);
    const expenseCategoryId = seedCategory(fixture, { id: 'category-expense', type: 'expense' });
    const transactionId = seedTransaction(fixture, {
      accountId,
      categoryId: incomeCategoryId,
      type: 'income',
      amount: 100,
      date: afterOpeningDate,
    });

    const updated = await updateTransaction(transactionId, {
      accountId,
      categoryId: expenseCategoryId,
      type: 'expense',
      amount: 250,
      date: beforeOpeningDate,
      note: 'Corrected date',
    });

    expect(updated).toMatchObject({
      accountId,
      categoryId: expenseCategoryId,
      type: 'expense',
      amount: 250,
      note: 'Corrected date',
    });
    expect(updated.date).toEqual(beforeOpeningDate);
    expect(accountBalance(fixture)).toBe(1_000);
  });

  it('reverses the old account delta and applies the new account delta using each opening date', async () => {
    const firstAccountId = seedAccount(fixture, { balance: 1_100 });
    const secondAccountId = seedAccount(fixture, {
      id: 'account-2',
      balance: 2_000,
      openingDate: new Date('2026-08-12T00:00:00.000Z'),
    });
    const incomeCategoryId = seedCategory(fixture);
    const expenseCategoryId = seedCategory(fixture, { id: 'category-expense', type: 'expense' });
    const transactionId = seedTransaction(fixture, {
      accountId: firstAccountId,
      categoryId: incomeCategoryId,
      type: 'income',
      amount: 100,
      date: afterOpeningDate,
    });

    await updateTransaction(transactionId, {
      accountId: secondAccountId,
      categoryId: expenseCategoryId,
      type: 'expense',
      amount: 400,
      date: new Date('2026-08-13T00:00:00.000Z'),
    });

    expect(accountBalance(fixture, firstAccountId)).toBe(1_000);
    expect(accountBalance(fixture, secondAccountId)).toBe(1_600);
    expect(transactionRow(fixture, transactionId)).toMatchObject({
      accountId: secondAccountId,
      categoryId: expenseCategoryId,
      type: 'expense',
      amount: 400,
    });
  });

  it('rolls back an updated transaction when its balance update fails', async () => {
    const accountId = seedAccount(fixture, { balance: 1_100 });
    const incomeCategoryId = seedCategory(fixture);
    const expenseCategoryId = seedCategory(fixture, { id: 'category-expense', type: 'expense' });
    const transactionId = seedTransaction(fixture, {
      accountId,
      categoryId: incomeCategoryId,
      type: 'income',
      amount: 100,
    });
    fixture.database.exec(`
      CREATE TRIGGER reject_balance_update
      BEFORE UPDATE OF balance ON accounts
      BEGIN
        SELECT RAISE(ABORT, 'balance update failed');
      END;
    `);

    await expect(
      updateTransaction(transactionId, {
        accountId,
        categoryId: expenseCategoryId,
        type: 'expense',
        amount: 200,
        date: afterOpeningDate,
      })
    ).rejects.toThrow('balance update failed');

    expect(accountBalance(fixture)).toBe(1_100);
    expect(transactionRow(fixture, transactionId)).toEqual({
      accountId,
      categoryId: incomeCategoryId,
      type: 'income',
      amount: 100,
      note: null,
      date: afterOpeningDate.getTime(),
    });
  });

  it('reverses the old effective delta and removes the row when deleting a transaction', async () => {
    const accountId = seedAccount(fixture, { balance: 900 });
    const categoryId = seedCategory(fixture, { type: 'expense' });
    const transactionId = seedTransaction(fixture, {
      accountId,
      categoryId,
      type: 'expense',
      amount: 100,
    });

    await deleteTransaction(transactionId);

    expect(accountBalance(fixture)).toBe(1_000);
    expect(transactionCount(fixture)).toBe(0);
  });

  it('rolls back a deleted transaction when its balance update fails', async () => {
    const accountId = seedAccount(fixture, { balance: 1_100 });
    const categoryId = seedCategory(fixture);
    const transactionId = seedTransaction(fixture, { accountId, categoryId, amount: 100 });
    fixture.database.exec(`
      CREATE TRIGGER reject_balance_update
      BEFORE UPDATE OF balance ON accounts
      BEGIN
        SELECT RAISE(ABORT, 'balance update failed');
      END;
    `);

    await expect(deleteTransaction(transactionId)).rejects.toThrow('balance update failed');

    expect(accountBalance(fixture)).toBe(1_100);
    expect(transactionCount(fixture)).toBe(1);
    expect(transactionRow(fixture, transactionId)).toMatchObject({
      accountId,
      categoryId,
      type: 'income',
      amount: 100,
    });
  });

  it('rejects a category whose type does not match the transaction type before writing', async () => {
    const accountId = seedAccount(fixture);
    const categoryId = seedCategory(fixture, { type: 'expense' });

    await expect(
      createTransaction({ accountId, categoryId, type: 'income', amount: 100, date: afterOpeningDate })
    ).rejects.toMatchObject({
      code: 'CATEGORY_TYPE_MISMATCH',
      message: 'Choose a category that matches the transaction type.',
    });
    expect(accountBalance(fixture)).toBe(1_000);
    expect(transactionCount(fixture)).toBe(0);
  });

  it('rejects archived categories before writing', async () => {
    const accountId = seedAccount(fixture);
    const categoryId = seedCategory(fixture, { archivedAt: afterOpeningDate.getTime() });

    await expect(
      createTransaction({ accountId, categoryId, type: 'income', amount: 100, date: afterOpeningDate })
    ).rejects.toMatchObject({
      code: 'CATEGORY_ARCHIVED',
      message: 'This category is archived.',
    });
    expect(transactionCount(fixture)).toBe(0);
  });

  it('rejects missing accounts, categories, transactions, and invalid amounts with domain errors', async () => {
    const accountId = seedAccount(fixture);
    const categoryId = seedCategory(fixture);

    await expect(
      createTransaction({
        accountId: 'missing-account',
        categoryId,
        type: 'income',
        amount: 100,
        date: afterOpeningDate,
      })
    ).rejects.toMatchObject({ code: 'ACCOUNT_NOT_FOUND', message: 'Account not found.' });
    await expect(
      createTransaction({
        accountId,
        categoryId: 'missing-category',
        type: 'income',
        amount: 100,
        date: afterOpeningDate,
      })
    ).rejects.toMatchObject({ code: 'CATEGORY_NOT_FOUND', message: 'Category not found.' });
    await expect(
      createTransaction({ accountId, categoryId, type: 'income', amount: 0, date: afterOpeningDate })
    ).rejects.toMatchObject({ code: 'INVALID_AMOUNT', message: 'Enter an amount greater than zero.' });
    await expect(
      updateTransaction('missing-transaction', {
        accountId,
        categoryId,
        type: 'income',
        amount: 100,
        date: afterOpeningDate,
      })
    ).rejects.toMatchObject({ code: 'TRANSACTION_NOT_FOUND', message: 'Transaction not found.' });
    await expect(deleteTransaction('missing-transaction')).rejects.toMatchObject({
      code: 'TRANSACTION_NOT_FOUND',
      message: 'Transaction not found.',
    });
  });

  it('rolls back the inserted transaction when the account balance update fails', async () => {
    const accountId = seedAccount(fixture);
    const categoryId = seedCategory(fixture);
    fixture.database.exec(`
      CREATE TRIGGER reject_balance_update
      BEFORE UPDATE OF balance ON accounts
      BEGIN
        SELECT RAISE(ABORT, 'balance update failed');
      END;
    `);

    await expect(
      createTransaction({ accountId, categoryId, type: 'income', amount: 100, date: afterOpeningDate })
    ).rejects.toThrow('balance update failed');

    expect(accountBalance(fixture)).toBe(1_000);
    expect(transactionCount(fixture)).toBe(0);
  });
});
