import { describe, expect, it, jest } from '@jest/globals';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { MonthPicker } from '@/components/finance/month-picker';
import { createUtcDate } from '@/lib/date/utc';

jest.mock('@rn-primitives/slot', () => ({ Slot: 'Slot' }));

function findByAccessibilityLabel(renderer: ReactTestRenderer, accessibilityLabel: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === accessibilityLabel);
}

describe('MonthPicker', () => {
  it('moves to the first day of the adjacent month when navigating', async () => {
    const onChange = jest.fn<(month: Date) => void>();
    let renderer!: ReactTestRenderer;

    await act(async () => {
      renderer = create(<MonthPicker value={createUtcDate(2026, 8, 18)} onChange={onChange} />);
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Chọn tháng trước').props.onPress();
      findByAccessibilityLabel(renderer, 'Chọn tháng sau').props.onPress();
    });

    expect(onChange).toHaveBeenNthCalledWith(1, createUtcDate(2026, 7, 1));
    expect(onChange).toHaveBeenNthCalledWith(2, createUtcDate(2026, 9, 1));
  });
});
