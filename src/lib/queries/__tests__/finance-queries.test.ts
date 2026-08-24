import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  getMonthSummary,
  getPrimaryAccount,
  listRecentTransactions,
  listTransactionCategories,
  listTransactions,
} from '@/lib/queries/finance-queries';
import { createUtcDate } from '@/lib/date/utc';

type SqliteValue = string | number | null | boolean;

type NodeStatement = {
  get: (...params: SqliteValue[]) => unknown;
  all: (...params: SqliteValue[]) => unknown[];
  run: (...params: SqliteValue[]) => unknown;
};

type NodeDatabase = {
  close: () => void;
  exec: (source: string) => void;
  prepare: (source: string) => NodeStatement;
};

type TestSqliteDatabase = {
  getFirstSync: <Row>(source: string, params?: SqliteValue[]) => Row | null;
  getAllSync: <Row>(source: string, params?: SqliteValue[]) => Row[];
};

// Node's in-memory SQLite keeps the query behavior, joins, ordering, and
// aggregate semantics real while the adapter mirrors Expo SQLite's sync reads.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (filename: string) => NodeDatabase;
};

let mockSqliteDb: TestSqliteDatabase;

jest.mock('@/db/client', () => ({
  get sqliteDb() {
    return mockSqliteDb;
  },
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
  name text NOT NULL,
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

function createFixture() {
  const database = new DatabaseSync(':memory:');
  database.exec(currentSchema);

  return {
    database,
    sqliteDb: {
      getFirstSync<Row>(source: string, params: SqliteValue[] = []) {
        return (database.prepare(source).get(...params) as Row | undefined) ?? null;
      },
      getAllSync<Row>(source: string, params: SqliteValue[] = []) {
        return database.prepare(source).all(...params) as Row[];
      },
    },
  };
}

function seedAccount(
  database: NodeDatabase,
  {
    id = 'account-1',
    name = 'Main account',
    createdAt = createUtcDate(2026, 8, 1),
  }: { id?: string; name?: string; createdAt?: Date } = {}
) {
  database
    .prepare(
      'INSERT INTO accounts (id, name, balance, opening_balance, opening_balance_date, currency, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(id, name, 900, 750, createdAt.getTime(), 'VND', createdAt.getTime());
  return id;
}

function seedCategory(
  database: NodeDatabase,
  {
    id = 'category-income',
    name = 'Salary',
    icon = 'banknote',
    type = 'income',
  }: { id?: string; name?: string; icon?: string; type?: 'income' | 'expense' } = {}
) {
  database
    .prepare('INSERT INTO categories (id, name, icon, type, is_system, archived_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, name, icon, type, 1, null);
  return id;
}

function seedTransaction(
  database: NodeDatabase,
  {
    id,
    accountId = 'account-1',
    categoryId = 'category-income',
    type = 'income',
    amount,
    date,
    note = null,
  }: {
    id: string;
    accountId?: string;
    categoryId?: string;
    type?: 'income' | 'expense';
    amount: number;
    date: Date;
    note?: string | null;
  }
) {
  database
    .prepare(
      'INSERT INTO transactions (id, account_id, category_id, type, amount, note, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      id,
      accountId,
      categoryId,
      type,
      amount,
      note,
      date.getTime(),
      date.getTime(),
      date.getTime()
    );
}

function calendarDate(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0
) {
  return createUtcDate(year, month, day, hour, minute, second, millisecond);
}

describe('finance queries', () => {
  let fixture: ReturnType<typeof createFixture>;

  beforeEach(() => {
    fixture = createFixture();
    mockSqliteDb = fixture.sqliteDb;
  });

  afterEach(() => {
    fixture.database.close();
  });

  it('returns null and zero-value collections when no account or transaction rows exist', async () => {
    await expect(getPrimaryAccount()).resolves.toBeNull();
    await expect(getMonthSummary('missing-account', calendarDate(2026, 8, 1))).resolves.toEqual({
      income: 0,
      expense: 0,
      net: 0,
    });
    await expect(
      listTransactions({ accountId: 'missing-account', month: calendarDate(2026, 8, 1) })
    ).resolves.toEqual([]);
  });

  it('returns the earliest-created account as the primary account with opening metadata', async () => {
    seedAccount(fixture.database, {
      id: 'account-later',
      name: 'Later account',
      createdAt: createUtcDate(2026, 8, 2),
    });
    seedAccount(fixture.database, {
      id: 'account-primary',
      name: 'Primary account',
      createdAt: createUtcDate(2026, 8, 1),
    });

    await expect(getPrimaryAccount()).resolves.toMatchObject({
      id: 'account-primary',
      name: 'Primary account',
      balance: 900,
      openingBalance: 750,
      currency: 'VND',
    });
  });

  it('uses inclusive month start and exclusive next-month boundaries for positive summary totals', async () => {
    const accountId = seedAccount(fixture.database);
    const incomeCategoryId = seedCategory(fixture.database);
    const expenseCategoryId = seedCategory(fixture.database, {
      id: 'category-expense',
      name: 'Food',
      icon: 'utensils',
      type: 'expense',
    });
    seedTransaction(fixture.database, {
      id: 'before-month',
      accountId,
      categoryId: incomeCategoryId,
      amount: 10,
      date: calendarDate(2026, 7, 31, 23, 59, 59, 999),
    });
    seedTransaction(fixture.database, {
      id: 'month-start',
      accountId,
      categoryId: incomeCategoryId,
      amount: 500,
      date: calendarDate(2026, 8, 1),
    });
    seedTransaction(fixture.database, {
      id: 'month-end',
      accountId,
      categoryId: expenseCategoryId,
      type: 'expense',
      amount: 180,
      date: calendarDate(2026, 8, 31, 23, 59, 59, 999),
    });
    seedTransaction(fixture.database, {
      id: 'next-month',
      accountId,
      categoryId: incomeCategoryId,
      amount: 40,
      date: calendarDate(2026, 9, 1),
    });

    await expect(getMonthSummary(accountId, calendarDate(2026, 8, 15, 12))).resolves.toEqual({
      income: 500,
      expense: 180,
      net: 320,
    });
  });

  it('returns newest-first display rows with category, account, note fallback, and signed amount metadata', async () => {
    const accountId = seedAccount(fixture.database, { name: 'Cash wallet' });
    const categoryId = seedCategory(fixture.database, {
      id: 'category-food',
      name: 'Food',
      icon: 'utensils',
      type: 'expense',
    });
    seedTransaction(fixture.database, {
      id: 'older',
      accountId,
      categoryId,
      type: 'expense',
      amount: 30,
      note: 'Lunch',
      date: calendarDate(2026, 8, 10, 9),
    });
    seedTransaction(fixture.database, {
      id: 'newer',
      accountId,
      categoryId,
      type: 'expense',
      amount: 75,
      note: null,
      date: calendarDate(2026, 8, 12, 9),
    });

    await expect(
      listTransactions({ accountId, month: calendarDate(2026, 8, 1) })
    ).resolves.toEqual([
      expect.objectContaining({
        id: 'newer',
        accountId,
        accountName: 'Cash wallet',
        accountCurrency: 'VND',
        categoryId,
        categoryName: 'Food',
        categoryIcon: 'utensils',
        note: null,
        displayNote: 'Food',
        type: 'expense',
        amount: 75,
        signedAmount: -75,
      }),
      expect.objectContaining({
        id: 'older',
        note: 'Lunch',
        displayNote: 'Lunch',
        signedAmount: -30,
      }),
    ]);
  });

  it('applies optional type and category filters and returns an empty list when nothing matches', async () => {
    const accountId = seedAccount(fixture.database);
    const incomeCategoryId = seedCategory(fixture.database);
    const expenseCategoryId = seedCategory(fixture.database, {
      id: 'category-expense',
      name: 'Food',
      icon: 'utensils',
      type: 'expense',
    });
    seedTransaction(fixture.database, {
      id: 'income-row',
      accountId,
      categoryId: incomeCategoryId,
      amount: 400,
      date: calendarDate(2026, 8, 5, 9),
    });
    seedTransaction(fixture.database, {
      id: 'expense-row',
      accountId,
      categoryId: expenseCategoryId,
      type: 'expense',
      amount: 120,
      date: calendarDate(2026, 8, 6, 9),
    });

    await expect(
      listTransactions({ accountId, month: calendarDate(2026, 8, 1), type: 'expense' })
    ).resolves.toEqual([expect.objectContaining({ id: 'expense-row' })]);
    await expect(
      listTransactions({
        accountId,
        month: calendarDate(2026, 8, 1),
        categoryId: incomeCategoryId,
      })
    ).resolves.toEqual([expect.objectContaining({ id: 'income-row' })]);
    await expect(
      listTransactions({
        accountId,
        month: calendarDate(2026, 8, 1),
        type: 'expense',
        categoryId: incomeCategoryId,
      })
    ).resolves.toEqual([]);
  });

  it('lists active categories alphabetically for the transaction filter', async () => {
    seedCategory(fixture.database, {
      id: 'category-transport',
      name: 'Transport',
      icon: 'car',
      type: 'expense',
    });
    seedCategory(fixture.database, {
      id: 'category-food',
      name: 'Food',
      icon: 'utensils',
      type: 'expense',
    });
    seedCategory(fixture.database, {
      id: 'category-archived',
      name: 'Archived',
      icon: 'archive',
      type: 'expense',
    });
    fixture.database
      .prepare('UPDATE categories SET archived_at = ? WHERE id = ?')
      .run(calendarDate(2026, 8, 1).getTime(), 'category-archived');

    await expect(listTransactionCategories()).resolves.toEqual([
      { id: 'category-food', name: 'Food', icon: 'utensils', type: 'expense' },
      { id: 'category-transport', name: 'Transport', icon: 'car', type: 'expense' },
    ]);
  });

  it('lists recent transactions newest-first with a limit for the overview dashboard', async () => {
    const accountId = seedAccount(fixture.database);
    const categoryId = seedCategory(fixture.database);
    seedTransaction(fixture.database, {
      id: 'oldest',
      accountId,
      categoryId,
      amount: 10,
      date: calendarDate(2026, 8, 1),
    });
    seedTransaction(fixture.database, {
      id: 'middle',
      accountId,
      categoryId,
      amount: 20,
      date: calendarDate(2026, 8, 2),
    });
    seedTransaction(fixture.database, {
      id: 'newest',
      accountId,
      categoryId,
      amount: 30,
      date: calendarDate(2026, 8, 3),
    });

    await expect(listRecentTransactions(accountId, 2)).resolves.toEqual([
      expect.objectContaining({ id: 'newest' }),
      expect.objectContaining({ id: 'middle' }),
    ]);
  });
});
