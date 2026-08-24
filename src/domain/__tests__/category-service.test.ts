import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import {
  archiveCategory,
  createCategory,
  deleteUnusedCategory,
  listActiveCategories,
  updateCategory,
} from '@/domain/category-service';

type SqliteValue = string | number | null | boolean;

type NodeStatement = {
  all: (...params: SqliteValue[]) => unknown[];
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
  getAllSync: <Row>(source: string, params?: SqliteValue[]) => Row[];
  runSync: (source: string, params?: SqliteValue[]) => unknown;
  withTransactionSync: (task: () => void) => void;
};

type CategoryFixture = {
  database: NodeDatabase;
  sqliteDb: TestSqliteDatabase;
};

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
  randomUUID: jest.fn(() => `generated-category-${++mockUuid}`),
}));

const currentSchema = `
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
  updated_at integer NOT NULL
);
`;

function createFixture(): CategoryFixture {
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

function seedCategory(
  fixture: CategoryFixture,
  {
    id = 'category-1',
    name = 'Food',
    type = 'expense',
    isSystem = false,
    archivedAt = null,
  }: {
    id?: string;
    name?: string;
    type?: 'income' | 'expense';
    isSystem?: boolean;
    archivedAt?: number | null;
  } = {}
) {
  fixture.database
    .prepare(
      'INSERT INTO categories (id, name, icon, type, is_system, archived_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(id, name, 'utensils', type, isSystem ? 1 : 0, archivedAt);
  return id;
}

function seedTransaction(fixture: CategoryFixture, categoryId: string) {
  fixture.database
    .prepare(
      'INSERT INTO transactions (id, account_id, category_id, type, amount, note, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run('transaction-1', 'account-1', categoryId, 'expense', 100, null, 1, 1, 1);
}

function categoryRow(fixture: CategoryFixture, id: string) {
  return fixture.database
    .prepare(
      'SELECT id, name, icon, type, is_system AS isSystem, archived_at AS archivedAt FROM categories WHERE id = ?'
    )
    .get(id) as
    | { id: string; name: string; icon: string; type: string; isSystem: number; archivedAt: number | null }
    | undefined;
}

describe('category service', () => {
  let fixture: CategoryFixture;

  beforeEach(() => {
    fixture = createFixture();
    mockSqliteDb = fixture.sqliteDb;
    mockUuid = 0;
  });

  afterEach(() => {
    fixture.database.close();
  });

  it('creates user categories with the requested metadata', async () => {
    const category = await createCategory({ name: 'Freelance', icon: 'briefcase', type: 'income' });

    expect(category).toMatchObject({
      id: 'generated-category-1',
      name: 'Freelance',
      icon: 'briefcase',
      type: 'income',
      isSystem: false,
      archivedAt: null,
    });
  });

  it('rejects a duplicate category name with a user-safe domain error', async () => {
    seedCategory(fixture, { name: 'Freelance', type: 'income' });

    await expect(
      createCategory({ name: 'Freelance', icon: 'briefcase', type: 'income' })
    ).rejects.toMatchObject({
      code: 'CATEGORY_NAME_TAKEN',
      message: 'A category with this name already exists.',
    });
    expect(
      fixture.database.prepare('SELECT count(*) AS count FROM categories WHERE name = ?').get('Freelance')
    ).toEqual({ count: 1 });
  });

  it('archives a user category and excludes it from new-transaction selection', async () => {
    const activeIncomeId = seedCategory(fixture, { id: 'income-active', name: 'Salary', type: 'income' });
    const archivedIncomeId = seedCategory(fixture, {
      id: 'income-archived',
      name: 'Old work',
      type: 'income',
    });
    seedCategory(fixture, { id: 'expense-active', name: 'Food', type: 'expense' });

    await archiveCategory(archivedIncomeId);

    expect(categoryRow(fixture, archivedIncomeId)?.archivedAt).toEqual(expect.any(Number));
    await expect(listActiveCategories('income')).resolves.toEqual([
      expect.objectContaining({ id: activeIncomeId, type: 'income', archivedAt: null }),
    ]);
  });

  it('hard-deletes an unused user category', async () => {
    const categoryId = seedCategory(fixture);

    await deleteUnusedCategory(categoryId);

    expect(categoryRow(fixture, categoryId)).toBeUndefined();
  });

  it('updates unused user category metadata', async () => {
    const categoryId = seedCategory(fixture, { name: 'Coffee' });

    const category = await updateCategory(categoryId, {
      name: 'Cafe',
      icon: 'cup.and.saucer',
      type: 'expense',
    });

    expect(category).toMatchObject({
      id: categoryId,
      name: 'Cafe',
      icon: 'cup.and.saucer',
      type: 'expense',
      isSystem: false,
      archivedAt: null,
    });
    expect(categoryRow(fixture, categoryId)).toMatchObject({
      name: 'Cafe',
      icon: 'cup.and.saucer',
      type: 'expense',
    });
  });

  it('rejects updates to system or used categories', async () => {
    const systemId = seedCategory(fixture, { id: 'system-category', isSystem: true });
    const usedId = seedCategory(fixture, { id: 'used-category', name: 'Coffee' });
    seedTransaction(fixture, usedId);

    await expect(
      updateCategory(systemId, { name: 'Bills', icon: 'receipt', type: 'expense' })
    ).rejects.toMatchObject({ code: 'SYSTEM_CATEGORY' });
    await expect(
      updateCategory(usedId, { name: 'Meals', icon: 'fork.knife', type: 'expense' })
    ).rejects.toMatchObject({ code: 'CATEGORY_IN_USE' });
  });

  it('archives a used user category and keeps it available to its historical transaction', async () => {
    const categoryId = seedCategory(fixture);
    seedTransaction(fixture, categoryId);

    await deleteUnusedCategory(categoryId);

    expect(categoryRow(fixture, categoryId)).toMatchObject({ id: categoryId, archivedAt: expect.any(Number) });
    expect(
      fixture.database.prepare('SELECT category_id AS categoryId FROM transactions WHERE id = ?').get('transaction-1')
    ).toEqual({ categoryId });
  });

  it('rejects deletion of system categories and leaves them unchanged', async () => {
    const categoryId = seedCategory(fixture, { isSystem: true });

    await expect(deleteUnusedCategory(categoryId)).rejects.toMatchObject({
      code: 'SYSTEM_CATEGORY',
      message: 'System categories cannot be deleted.',
    });
    await expect(archiveCategory(categoryId)).rejects.toMatchObject({
      code: 'SYSTEM_CATEGORY',
      message: 'System categories cannot be deleted.',
    });
    expect(categoryRow(fixture, categoryId)).toMatchObject({ id: categoryId, isSystem: 1, archivedAt: null });
  });

  it('rejects category IDs that do not exist', async () => {
    await expect(archiveCategory('missing-category')).rejects.toMatchObject({
      code: 'CATEGORY_NOT_FOUND',
      message: 'Category not found.',
    });
    await expect(deleteUnusedCategory('missing-category')).rejects.toMatchObject({
      code: 'CATEGORY_NOT_FOUND',
      message: 'Category not found.',
    });
  });
});
