import { describe, expect, it, jest } from '@jest/globals';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { TransactionRow } from '@/components/finance/transaction-row';
import { createUtcDate } from '@/lib/date/utc';

jest.mock('@rn-primitives/slot', () => ({ Slot: 'Slot' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));

function findByAccessibilityLabel(renderer: ReactTestRenderer, accessibilityLabel: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === accessibilityLabel);
}

describe('TransactionRow', () => {
  it('opens the transaction and exposes a labelled delete button with its signed amount', async () => {
    const onDelete = jest.fn<(id: string) => void>();
    const onPress = jest.fn<(id: string) => void>();
    let renderer!: ReactTestRenderer;

    await act(async () => {
      renderer = create(
        <TransactionRow
          accountName="Tiền mặt"
          categoryIcon="utensils"
          categoryName="Đồ uống"
          date={createUtcDate(2026, 8, 18)}
          displayNote="Đồ uống"
          id="transaction-1"
          onDelete={onDelete}
          onPress={onPress}
          signedAmount={-125_000}
          type="expense"
        />
      );
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Sửa giao dịch Đồ uống').props.onPress();
      findByAccessibilityLabel(renderer, 'Xóa giao dịch Đồ uống').props.onPress();
    });

    expect(onPress).toHaveBeenCalledWith('transaction-1');
    expect(onDelete).toHaveBeenCalledWith('transaction-1');
    expect(findByAccessibilityLabel(renderer, 'Chi −125.000 ₫')).toBeDefined();
  });
});
