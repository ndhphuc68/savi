import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

function randomUUID() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-crypto').randomUUID();
}

export const accounts = sqliteTable('accounts', {
  id: text('id').primaryKey().$defaultFn(() => randomUUID()),
  name: text('name').notNull(),
  balance: integer('balance').notNull().default(0),
  openingBalance: integer('opening_balance').notNull().default(0),
  openingBalanceDate: integer('opening_balance_date', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
  currency: text('currency').notNull().default('VND'),
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey().$defaultFn(() => randomUUID()),
  // Unique so the default-category seed in `use-migrations.ts` can safely use
  // `.onConflictDoNothing()` instead of relying on a non-atomic
  // check-then-insert (which can double-insert under React Strict
  // Mode/Fast Refresh's double effect invocation).
  name: text('name').notNull().unique(),
  icon: text('icon').notNull(),
  type: text('type', { enum: ['income', 'expense'] }).notNull(),
  isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
  archivedAt: integer('archived_at', { mode: 'timestamp' }),
});

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey().$defaultFn(() => randomUUID()),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    type: text('type', { enum: ['income', 'expense'] }).notNull(),
    amount: integer('amount').notNull(),
    note: text('note'),
    date: integer('date', { mode: 'timestamp' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    index('transactions_date_idx').on(table.date),
    index('transactions_category_id_idx').on(table.categoryId),
    index('transactions_account_id_idx').on(table.accountId),
  ]
);
