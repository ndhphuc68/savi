import { describe, expect, it } from '@jest/globals';

// Node 24 ships SQLite, so this verifies the migration against a real database
// without adding a test-only dependency to the Expo app.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (filename: string) => {
    close: () => void;
    exec: (sql: string) => void;
    prepare: (sql: string) => { get: () => unknown; run: (...params: unknown[]) => void };
  };
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('node:fs') as { readFileSync: (path: string, encoding: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { resolve } = require('node:path') as { resolve: (...parts: string[]) => string };

const legacySchema = `
CREATE TABLE accounts (
  id text PRIMARY KEY,
  name text NOT NULL,
  balance integer DEFAULT 0 NOT NULL,
  currency text DEFAULT 'VND' NOT NULL,
  created_at integer NOT NULL
);
CREATE TABLE categories (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  icon text NOT NULL,
  type text NOT NULL
);
CREATE TABLE transactions (
  id text PRIMARY KEY,
  account_id text NOT NULL,
  category_id text NOT NULL,
  amount integer NOT NULL,
  note text,
  date integer NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL,
  CONSTRAINT fk_transactions_account_id_accounts_id_fk FOREIGN KEY (account_id) REFERENCES accounts(id),
  CONSTRAINT fk_transactions_category_id_categories_id_fk FOREIGN KEY (category_id) REFERENCES categories(id)
);
`;

describe('Thu–chi migration backfill', () => {
  it('preserves legacy IDs and displayed balance while backfilling transaction semantics', () => {
    const database = new DatabaseSync(':memory:');

    try {
      database.exec(legacySchema);
      database.prepare(
        "INSERT INTO accounts (id, name, balance, currency, created_at) VALUES ('account-1', 'Cash', 1250000, 'VND', 1724436000000)"
      ).run();
      database.prepare(
        "INSERT INTO categories (id, name, icon, type) VALUES ('category-income', 'Salary', 'banknote', 'income')"
      ).run();
      database.prepare(
        "INSERT INTO categories (id, name, icon, type) VALUES ('category-expense', 'Custom food', 'utensils', 'expense')"
      ).run();
      database.prepare(
        "INSERT INTO transactions (id, account_id, category_id, amount, note, date, created_at, updated_at) VALUES ('transaction-income', 'account-1', 'category-income', -500000, NULL, 1724522400000, 1724522400000, 1724522400000)"
      ).run();
      database.prepare(
        "INSERT INTO transactions (id, account_id, category_id, amount, note, date, created_at, updated_at) VALUES ('transaction-expense', 'account-1', 'category-expense', 75000, NULL, 1724608800000, 1724608800000, 1724608800000)"
      ).run();

      database.exec(
        readFileSync(
          resolve(
            process.cwd(),
            'drizzle',
            '20260824120000_thu_chi_mvp',
            'migration.sql'
          ),
          'utf8'
        )
      );

      expect(
        database
          .prepare(
            "SELECT id, balance, opening_balance AS openingBalance, opening_balance_date AS openingBalanceDate FROM accounts WHERE id = 'account-1'"
          )
          .get()
      ).toEqual({
        id: 'account-1',
        balance: 1_250_000,
        openingBalance: 1_250_000,
        openingBalanceDate: 1_724_436_000_000,
      });
      expect(
        database
          .prepare("SELECT id, amount, type FROM transactions WHERE id = 'transaction-income'")
          .get()
      ).toEqual({ id: 'transaction-income', amount: 500_000, type: 'income' });
      expect(
        database
          .prepare("SELECT id, amount, type FROM transactions WHERE id = 'transaction-expense'")
          .get()
      ).toEqual({ id: 'transaction-expense', amount: 75_000, type: 'expense' });
      expect(
        database
          .prepare("SELECT id, is_system AS isSystem, archived_at AS archivedAt FROM categories WHERE id = 'category-income'")
          .get()
      ).toEqual({ id: 'category-income', isSystem: 1, archivedAt: null });
      expect(
        database
          .prepare("SELECT id, is_system AS isSystem FROM categories WHERE id = 'category-expense'")
          .get()
      ).toEqual({ id: 'category-expense', isSystem: 0 });
    } finally {
      database.close();
    }
  });
});
