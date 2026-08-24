import { randomUUID } from 'expo-crypto';

import { sqliteDb } from '../db/client';
import type { TransactionType } from './balance';
import { DomainError } from './errors';

export type Category = {
  id: string;
  name: string;
  icon: string;
  type: TransactionType;
  isSystem: boolean;
  archivedAt: Date | null;
};

type CategoryRow = {
  id: string;
  name: string;
  icon: string;
  type: TransactionType;
  isSystem: number;
  archivedAt: number | null;
};

function rowToCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    type: row.type,
    isSystem: Boolean(row.isSystem),
    archivedAt: row.archivedAt === null ? null : new Date(row.archivedAt),
  };
}

function findCategory(id: string): Category | null {
  const row = sqliteDb.getFirstSync<CategoryRow>(
    `SELECT
      id,
      name,
      icon,
      type,
      is_system AS isSystem,
      archived_at AS archivedAt
    FROM categories
    WHERE id = ?`,
    [id]
  );

  return row ? rowToCategory(row) : null;
}

function requireUserCategory(id: string): Category {
  const category = findCategory(id);
  if (!category) throw new DomainError('CATEGORY_NOT_FOUND');
  if (category.isSystem) throw new DomainError('SYSTEM_CATEGORY');
  return category;
}

function validateCategoryInput(input: { name: string; icon: string; type: TransactionType }) {
  if (!input.name.trim() || !input.icon.trim()) throw new DomainError('INVALID_CATEGORY');
  if (input.type !== 'income' && input.type !== 'expense') {
    throw new DomainError('INVALID_TRANSACTION_TYPE');
  }
}

function isDuplicateCategoryNameError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.includes('UNIQUE constraint failed: categories.name')
  );
}

export async function createCategory(input: {
  name: string;
  icon: string;
  type: TransactionType;
}): Promise<Category> {
  validateCategoryInput(input);

  const category: Category = {
    id: randomUUID(),
    name: input.name.trim(),
    icon: input.icon.trim(),
    type: input.type,
    isSystem: false,
    archivedAt: null,
  };
  try {
    sqliteDb.runSync(
      'INSERT INTO categories (id, name, icon, type, is_system, archived_at) VALUES (?, ?, ?, ?, ?, ?)',
      [category.id, category.name, category.icon, category.type, 0, null]
    );
  } catch (error) {
    if (isDuplicateCategoryNameError(error)) {
      throw new DomainError('CATEGORY_NAME_TAKEN');
    }
    throw error;
  }

  return category;
}

export async function archiveCategory(id: string): Promise<void> {
  sqliteDb.withTransactionSync(() => {
    const category = requireUserCategory(id);
    if (category.archivedAt !== null) return;

    sqliteDb.runSync('UPDATE categories SET archived_at = ? WHERE id = ?', [Date.now(), id]);
  });
}

export async function updateCategory(
  id: string,
  input: { name: string; icon: string; type: TransactionType }
): Promise<Category> {
  validateCategoryInput(input);

  let updated: Category | null = null;
  try {
    sqliteDb.withTransactionSync(() => {
      const category = requireUserCategory(id);
      if (category.archivedAt !== null) throw new DomainError('CATEGORY_ARCHIVED');
      const transaction = sqliteDb.getFirstSync<{ id: string }>(
        'SELECT id FROM transactions WHERE category_id = ? LIMIT 1',
        [id]
      );
      if (transaction) throw new DomainError('CATEGORY_IN_USE');

      sqliteDb.runSync('UPDATE categories SET name = ?, icon = ?, type = ? WHERE id = ?', [
        input.name.trim(),
        input.icon.trim(),
        input.type,
        id,
      ]);
      updated = {
        ...category,
        name: input.name.trim(),
        icon: input.icon.trim(),
        type: input.type,
      };
    });
  } catch (error) {
    if (isDuplicateCategoryNameError(error)) {
      throw new DomainError('CATEGORY_NAME_TAKEN');
    }
    throw error;
  }

  if (!updated) throw new DomainError('CATEGORY_NOT_FOUND');
  return updated;
}

export async function deleteUnusedCategory(id: string): Promise<void> {
  sqliteDb.withTransactionSync(() => {
    requireUserCategory(id);
    const transaction = sqliteDb.getFirstSync<{ id: string }>(
      'SELECT id FROM transactions WHERE category_id = ? LIMIT 1',
      [id]
    );

    if (transaction) {
      sqliteDb.runSync('UPDATE categories SET archived_at = ? WHERE id = ?', [Date.now(), id]);
      return;
    }

    sqliteDb.runSync('DELETE FROM categories WHERE id = ?', [id]);
  });
}

export async function listActiveCategories(type?: TransactionType): Promise<Category[]> {
  const rows = type
    ? sqliteDb.getAllSync<CategoryRow>(
        `SELECT
          id,
          name,
          icon,
          type,
          is_system AS isSystem,
          archived_at AS archivedAt
        FROM categories
        WHERE archived_at IS NULL AND type = ?
        ORDER BY name ASC`,
        [type]
      )
    : sqliteDb.getAllSync<CategoryRow>(
        `SELECT
          id,
          name,
          icon,
          type,
          is_system AS isSystem,
          archived_at AS archivedAt
        FROM categories
        WHERE archived_at IS NULL
        ORDER BY name ASC`
      );

  return rows.map(rowToCategory);
}
