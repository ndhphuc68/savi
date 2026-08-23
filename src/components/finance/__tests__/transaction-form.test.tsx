import { describe, expect, it, jest } from '@jest/globals';
import type { ComponentProps } from 'react';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import { TransactionForm } from '@/components/finance/transaction-form';

jest.mock('@rn-primitives/slot', () => ({ Slot: 'Slot' }));

type SubmitHandler = ComponentProps<typeof TransactionForm>['onSubmit'];
type FormValues = Parameters<SubmitHandler>[0];
type AsyncSubmitHandler = (values: FormValues) => Promise<void>;

function createSubmitHandler() {
  return jest.fn<(values: FormValues) => void>();
}

function createAsyncSubmitHandler() {
  return jest.fn<AsyncSubmitHandler>();
}

const today = new Date();
const todayInput = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
  today.getDate()
).padStart(2, '0')}`;

const categories = [
  { id: 'food', name: 'Food', icon: 'utensils', type: 'expense' as const, archivedAt: null },
  { id: 'salary', name: 'Salary', icon: 'banknote', type: 'income' as const, archivedAt: null },
  { id: 'archived', name: 'Archived', icon: 'archive', type: 'expense' as const, archivedAt: new Date() },
];

function findByAccessibilityLabel(renderer: ReactTestRenderer, accessibilityLabel: string): ReactTestInstance {
  return renderer.root.find(
    (node) => node.props.accessibilityLabel === accessibilityLabel
  );
}

function hasText(renderer: ReactTestRenderer, text: string): boolean {
  return renderer.root.findAll((node) => node.props.children === text).length > 0;
}

async function renderForm(overrides?: Partial<React.ComponentProps<typeof TransactionForm>>) {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(
      <TransactionForm
        mode="create"
        categories={categories}
        initialValues={{ accountId: 'account-1' }}
        isSaving={false}
        onCancel={jest.fn()}
        onSubmit={createSubmitHandler()}
        {...overrides}
      />
    );
  });
  return renderer;
}

describe('TransactionForm', () => {
  it('defaults a new transaction to Chi and today', async () => {
    const renderer = await renderForm();

    expect(findByAccessibilityLabel(renderer, 'Chọn loại Chi').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(findByAccessibilityLabel(renderer, 'Ngày giao dịch').props.value).toBe(todayInput);
  });

  it('clears an incompatible category and requires a replacement after changing type', async () => {
    const onSubmit = createSubmitHandler();
    const renderer = await renderForm({
      initialValues: { accountId: 'account-1', type: 'income', categoryId: 'salary' },
      onSubmit,
    });

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Chọn loại Chi').props.onPress();
    });

    expect(() => findByAccessibilityLabel(renderer, 'Chọn danh mục Salary')).toThrow();
    expect(findByAccessibilityLabel(renderer, 'Chọn danh mục Food')).toBeDefined();
    expect(hasText(renderer, 'Choose a category that matches the transaction type.')).toBe(true);

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lưu giao dịch').props.onPress();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('clears an archived edit category that is absent from the active list after changing type', async () => {
    const onSubmit = createSubmitHandler();
    const activeCategories = categories.filter((category) => category.archivedAt === null);
    const renderer = await renderForm({
      categories: activeCategories,
      initialValues: {
        accountId: 'account-1',
        amount: '10000',
        categoryId: 'archived',
        type: 'expense',
      },
      onSubmit,
    });

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Chọn loại Thu').props.onPress();
    });

    expect(hasText(renderer, 'Choose a category that matches the transaction type.')).toBe(true);

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lưu giao dịch').props.onPress();
    });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('parses the entered date and trims the note before saving', async () => {
    const onSubmit = createAsyncSubmitHandler().mockResolvedValue(undefined);
    const renderer = await renderForm({
      initialValues: { accountId: 'account-1', categoryId: 'food' },
      onSubmit,
    });

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Số tiền').props.onChangeText('25000');
      findByAccessibilityLabel(renderer, 'Ngày giao dịch').props.onChangeText('2026-08-24');
      findByAccessibilityLabel(renderer, 'Ghi chú').props.onChangeText('  Lunch  ');
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lưu giao dịch').props.onPress();
    });

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'account-1',
        amount: 25_000,
        categoryId: 'food',
        date: new Date(2026, 7, 24),
        note: 'Lunch',
        type: 'expense',
      })
    );
  });

  it('disables save while a save is pending without clearing values', async () => {
    const onSubmit = createSubmitHandler();
    const renderer = await renderForm({
      initialValues: { accountId: 'account-1', amount: '90000', categoryId: 'food', note: 'Coffee' },
      isSaving: true,
      onSubmit,
    });

    const saveButton = findByAccessibilityLabel(renderer, 'Lưu giao dịch');
    expect(saveButton.props.disabled).toBe(true);
    expect(findByAccessibilityLabel(renderer, 'Số tiền').props.value).toBe('90000');
    expect(findByAccessibilityLabel(renderer, 'Ghi chú').props.value).toBe('Coffee');

    await act(async () => {
      saveButton.props.onPress();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps values visible and shows a safe error when saving fails', async () => {
    const renderer = await renderForm({
      initialValues: { accountId: 'account-1', categoryId: 'food' },
      onSubmit: createAsyncSubmitHandler().mockRejectedValue(new Error('SQLite table details')),
    });

    await act(async () => {
      findByAccessibilityLabel(renderer, 'Số tiền').props.onChangeText('32000');
      findByAccessibilityLabel(renderer, 'Ghi chú').props.onChangeText('Dinner');
    });
    await act(async () => {
      findByAccessibilityLabel(renderer, 'Lưu giao dịch').props.onPress();
    });

    expect(findByAccessibilityLabel(renderer, 'Số tiền').props.value).toBe('32000');
    expect(findByAccessibilityLabel(renderer, 'Ghi chú').props.value).toBe('Dinner');
    expect(hasText(renderer, 'Unable to save this transaction. Please try again.')).toBe(true);
    expect(hasText(renderer, 'SQLite table details')).toBe(false);
  });
});
