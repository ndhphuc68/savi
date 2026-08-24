import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Alert } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { CategoryManagement, type ManagedCategory } from '@/components/finance/category-management';

const mockCreateCategory = jest.fn<(input: unknown) => Promise<void>>();
const mockUpdateCategory = jest.fn<(id: unknown, input: unknown) => Promise<void>>();
const mockArchiveCategory = jest.fn<(id: unknown) => Promise<void>>();
const mockDeleteUnusedCategory = jest.fn<(id: unknown) => Promise<void>>();
const mockAlert = jest.fn();

jest.mock('@rn-primitives/slot', () => ({ Slot: 'Slot' }));
jest.mock('@/domain/category-service', () => ({
  createCategory: (input: unknown) => mockCreateCategory(input as never),
  updateCategory: (id: unknown, input: unknown) => mockUpdateCategory(id as never, input as never),
  archiveCategory: (id: unknown) => mockArchiveCategory(id as never),
  deleteUnusedCategory: (id: unknown) => mockDeleteUnusedCategory(id as never),
}));
const categories: ManagedCategory[] = [
  {
    id: 'system-food',
    name: 'Ăn uống',
    icon: 'utensils',
    type: 'expense',
    isSystem: true,
    archivedAt: null,
    transactionCount: 0,
  },
  {
    id: 'unused-user',
    name: 'Cà phê',
    icon: 'coffee',
    type: 'expense',
    isSystem: false,
    archivedAt: null,
    transactionCount: 0,
  },
  {
    id: 'used-user',
    name: 'Lương',
    icon: 'banknote',
    type: 'income',
    isSystem: false,
    archivedAt: null,
    transactionCount: 2,
  },
  {
    id: 'archived-user',
    name: 'Cũ',
    icon: 'archive',
    type: 'expense',
    isSystem: false,
    archivedAt: new Date(),
    transactionCount: 1,
  },
];

function findByAccessibilityLabel(renderer: ReactTestRenderer, accessibilityLabel: string) {
  return renderer.root.find((node) => node.props.accessibilityLabel === accessibilityLabel);
}

function hasAccessibilityLabel(renderer: ReactTestRenderer, accessibilityLabel: string) {
  return renderer.root.findAll((node) => node.props.accessibilityLabel === accessibilityLabel).length > 0;
}

async function renderCategoryManagement() {
  let renderer!: ReactTestRenderer;
  const onChanged = jest.fn();
  await act(async () => {
    renderer = create(<CategoryManagement categories={categories} onChanged={onChanged} />);
  });
  return { renderer, onChanged };
}

describe('CategoryManagement', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation((...args: unknown[]) => {
      mockAlert(...args);
    });
    mockCreateCategory.mockResolvedValue(undefined);
    mockUpdateCategory.mockResolvedValue(undefined);
    mockArchiveCategory.mockResolvedValue(undefined);
    mockDeleteUnusedCategory.mockResolvedValue(undefined);
    mockAlert.mockReset();
  });

  it('hides actions for system and archived categories', async () => {
    const { renderer } = await renderCategoryManagement();

    expect(hasAccessibilityLabel(renderer, 'Xóa Ăn uống')).toBe(false);
    expect(hasAccessibilityLabel(renderer, 'Sửa Ăn uống')).toBe(false);
    expect(hasAccessibilityLabel(renderer, 'Xóa Cũ')).toBe(false);
    expect(hasAccessibilityLabel(renderer, 'Lưu trữ Cũ')).toBe(false);
  });

  it('allows unused user categories to be edited and deleted', async () => {
    const { renderer, onChanged } = await renderCategoryManagement();

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Sửa Cà phê').props.onPress();
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Tên danh mục').props.onChangeText('Cafe');
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lưu danh mục').props.onPress();
    });

    expect(mockUpdateCategory).toHaveBeenCalledWith(
      'unused-user',
      expect.objectContaining({ name: 'Cafe', icon: 'coffee', type: 'expense' })
    );
    expect(onChanged).toHaveBeenCalled();

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Xóa Cà phê').props.onPress();
    });
    const actions = mockAlert.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    await act(async () => {
      actions.find((action) => action.text === 'Xóa')?.onPress?.();
    });
    expect(mockDeleteUnusedCategory).toHaveBeenCalledWith('unused-user');
  });

  it('shows only archive action for used user categories', async () => {
    const { renderer } = await renderCategoryManagement();

    expect(hasAccessibilityLabel(renderer, 'Sửa Lương')).toBe(false);
    expect(hasAccessibilityLabel(renderer, 'Xóa Lương')).toBe(false);
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lưu trữ Lương').props.onPress();
    });

    expect(mockArchiveCategory).toHaveBeenCalledWith('used-user');
  });
});
