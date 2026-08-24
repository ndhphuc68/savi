import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import TransactionsScreen from '@/app/(tabs)/transactions';
import { createUtcDate } from '@/lib/date/utc';

const mockGetPrimaryAccount = jest.fn<() => Promise<{ id: string } | null>>();
const mockListTransactionCategories = jest.fn<() => Promise<unknown[]>>();
const mockListTransactions = jest.fn<(filters?: unknown) => Promise<unknown[]>>();
const mockPush = jest.fn<(route: unknown) => void>();
const mockUpdatedAt = createUtcDate(2026, 8, 1);
const mockUseLiveQuery = jest.fn((_query?: unknown) => ({ data: [], error: undefined, updatedAt: mockUpdatedAt }));
const mockDeleteTransaction = jest.fn<(id: unknown) => Promise<void>>();

jest.mock('@rn-primitives/slot', () => ({ Slot: 'Slot' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('drizzle-orm/expo-sqlite', () => ({
  useLiveQuery: (query: unknown) => mockUseLiveQuery(query),
}));
jest.mock('@/db/client', () => ({
  db: { select: () => ({ from: () => ({}) }) },
}));
jest.mock('@/db/schema', () => ({
  accounts: { id: 'accounts.id' },
  categories: { id: 'categories.id' },
  transactions: { id: 'transactions.id' },
}));
jest.mock('@/domain/transaction-service', () => ({
  deleteTransaction: (id: unknown) => mockDeleteTransaction(id),
}));
jest.mock('@/lib/queries/finance-queries', () => ({
  getPrimaryAccount: () => mockGetPrimaryAccount(),
  listTransactionCategories: () => mockListTransactionCategories(),
  listTransactions: (filters: unknown) => mockListTransactions(filters),
}));

function hasText(renderer: ReactTestRenderer, text: string) {
  return renderer.root.findAll((node) => node.props.children === text).length > 0;
}

function findByAccessibilityLabel(renderer: ReactTestRenderer, accessibilityLabel: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === accessibilityLabel);
}

describe('TransactionsScreen', () => {
  beforeEach(() => {
    mockGetPrimaryAccount.mockResolvedValue({ id: 'account-1' });
    mockListTransactionCategories.mockResolvedValue([]);
    mockListTransactions.mockResolvedValue([]);
    mockPush.mockReset();
  });

  it('shows the required monthly empty state and opens the add-transaction route', async () => {
    let renderer!: ReactTestRenderer;

    await act(async () => {
      renderer = create(<TransactionsScreen />);
    });
    await act(async () => {
      await new Promise<void>((resolve) => setImmediate(resolve));
    });

    expect(hasText(renderer, 'Chưa có giao dịch nào trong tháng này.')).toBe(true);
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Thêm giao dịch').props.onPress();
    });
    expect(mockPush).toHaveBeenCalledWith('/transaction-form');
  });
});
