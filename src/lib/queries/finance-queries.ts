import type { TransactionType } from '@/domain/balance';
import { sqliteDb } from '@/db/client';
import { getUtcMonthBounds } from '@/lib/date/utc';

export type Account = {
  id: string;
  name: string;
  balance: number;
  openingBalance: number;
  openingBalanceDate: Date;
  currency: string;
  createdAt: Date;
};

export type TransactionListItem = {
  id: string;
  accountId: string;
  accountName: string;
  accountCurrency: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  type: TransactionType;
  amount: number;
  signedAmount: number;
  note: string | null;
  displayNote: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type TransactionCategory = {
  id: string;
  name: string;
  icon: string;
  type: TransactionType;
};

type AccountRow = {
  id: string;
  name: string;
  balance: number;
  openingBalance: number;
  openingBalanceDate: number;
  currency: string;
  createdAt: number;
};

type MonthSummaryRow = {
  income: number;
  expense: number;
};

type TransactionListRow = {
  id: string;
  accountId: string;
  accountName: string;
  accountCurrency: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  type: TransactionType;
  amount: number;
  note: string | null;
  date: number;
  createdAt: number;
  updatedAt: number;
};

type TransactionCategoryRow = TransactionCategory;

type TransactionFilters = {
  accountId: string;
  month: Date;
  type?: TransactionType;
  categoryId?: string;
};

function getMonthBounds(month: Date) {
  return getUtcMonthBounds(month);
}

function rowToAccount(row: AccountRow): Account {
  return {
    id: row.id,
    name: row.name,
    balance: row.balance,
    openingBalance: row.openingBalance,
    openingBalanceDate: new Date(row.openingBalanceDate),
    currency: row.currency,
    createdAt: new Date(row.createdAt),
  };
}

function rowToTransactionListItem(row: TransactionListRow): TransactionListItem {
  return {
    id: row.id,
    accountId: row.accountId,
    accountName: row.accountName,
    accountCurrency: row.accountCurrency,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    categoryIcon: row.categoryIcon,
    type: row.type,
    amount: row.amount,
    signedAmount: row.type === 'income' ? row.amount : -row.amount,
    note: row.note,
    displayNote: row.note?.trim() || row.categoryName,
    date: new Date(row.date),
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

export async function getPrimaryAccount(): Promise<Account | null> {
  const row = sqliteDb.getFirstSync<AccountRow>(
    `SELECT
      id,
      name,
      balance,
      opening_balance AS openingBalance,
      opening_balance_date AS openingBalanceDate,
      currency,
      created_at AS createdAt
    FROM accounts
    ORDER BY created_at ASC, id ASC
    LIMIT 1`
  );

  return row ? rowToAccount(row) : null;
}

export async function getMonthSummary(
  accountId: string,
  month: Date
): Promise<{ income: number; expense: number; net: number }> {
  const { start, nextMonth } = getMonthBounds(month);
  const summary = sqliteDb.getFirstSync<MonthSummaryRow>(
    `SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
    FROM transactions
    WHERE account_id = ? AND date >= ? AND date < ?`,
    [accountId, start, nextMonth]
  ) ?? { income: 0, expense: 0 };

  return { ...summary, net: summary.income - summary.expense };
}

export async function listTransactionCategories(): Promise<TransactionCategory[]> {
  return sqliteDb.getAllSync<TransactionCategoryRow>(
    `SELECT id, name, icon, type
    FROM categories
    WHERE archived_at IS NULL
    ORDER BY name ASC, id ASC`
  );
}

export async function listRecentTransactions(accountId: string, limit = 5): Promise<TransactionListItem[]> {
  const rows = sqliteDb.getAllSync<TransactionListRow>(
    `SELECT
      transactions.id,
      transactions.account_id AS accountId,
      accounts.name AS accountName,
      accounts.currency AS accountCurrency,
      transactions.category_id AS categoryId,
      categories.name AS categoryName,
      categories.icon AS categoryIcon,
      transactions.type,
      transactions.amount,
      transactions.note,
      transactions.date,
      transactions.created_at AS createdAt,
      transactions.updated_at AS updatedAt
    FROM transactions
    INNER JOIN accounts ON accounts.id = transactions.account_id
    INNER JOIN categories ON categories.id = transactions.category_id
    WHERE transactions.account_id = ?
    ORDER BY transactions.date DESC, transactions.created_at DESC, transactions.id DESC
    LIMIT ?`,
    [accountId, limit]
  );

  return rows.map(rowToTransactionListItem);
}

export async function listTransactions(filters: TransactionFilters): Promise<TransactionListItem[]> {
  const { start, nextMonth } = getMonthBounds(filters.month);
  const clauses = ['transactions.account_id = ?', 'transactions.date >= ?', 'transactions.date < ?'];
  const params: (string | number)[] = [filters.accountId, start, nextMonth];

  if (filters.type) {
    clauses.push('transactions.type = ?');
    params.push(filters.type);
  }
  if (filters.categoryId) {
    clauses.push('transactions.category_id = ?');
    params.push(filters.categoryId);
  }

  const rows = sqliteDb.getAllSync<TransactionListRow>(
    `SELECT
      transactions.id,
      transactions.account_id AS accountId,
      accounts.name AS accountName,
      accounts.currency AS accountCurrency,
      transactions.category_id AS categoryId,
      categories.name AS categoryName,
      categories.icon AS categoryIcon,
      transactions.type,
      transactions.amount,
      transactions.note,
      transactions.date,
      transactions.created_at AS createdAt,
      transactions.updated_at AS updatedAt
    FROM transactions
    INNER JOIN accounts ON accounts.id = transactions.account_id
    INNER JOIN categories ON categories.id = transactions.category_id
    WHERE ${clauses.join(' AND ')}
    ORDER BY transactions.date DESC, transactions.created_at DESC, transactions.id DESC`,
    params
  );

  return rows.map(rowToTransactionListItem);
}
