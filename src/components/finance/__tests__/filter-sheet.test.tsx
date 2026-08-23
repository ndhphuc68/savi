import { describe, expect, it, jest } from '@jest/globals';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { FilterSheet } from '@/components/finance/filter-sheet';

jest.mock('@rn-primitives/slot', () => ({ Slot: 'Slot' }));

function findByAccessibilityLabel(renderer: ReactTestRenderer, accessibilityLabel: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === accessibilityLabel);
}

describe('FilterSheet', () => {
  it('applies the chosen type and category together', async () => {
    const onApply = jest.fn();
    let renderer!: ReactTestRenderer;

    await act(async () => {
      renderer = create(
        <FilterSheet
          categories={[
            { id: 'food', name: 'Ăn uống', icon: 'utensils', type: 'expense' },
            { id: 'salary', name: 'Lương', icon: 'banknote', type: 'income' },
          ]}
          onApply={onApply}
          onClose={jest.fn()}
          value={{}}
          visible
        />
      );
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lọc giao dịch Chi').props.onPress();
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lọc danh mục Ăn uống').props.onPress();
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Áp dụng bộ lọc').props.onPress();
    });

    expect(onApply).toHaveBeenCalledWith({ categoryId: 'food', type: 'expense' });
  });
});
