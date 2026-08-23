import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

import { AmountText } from '@/components/finance/amount-text';
import { CategoryPicker, type TransactionCategoryOption } from '@/components/finance/category-picker';
import { FormField } from '@/components/finance/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import type { TransactionType } from '@/domain/balance';
import {
  formatTransactionDate,
  transactionFormSchema,
  type TransactionFormInput,
  type TransactionFormOutput,
} from '@/lib/validation/transaction-schema';

const CATEGORY_TYPE_MISMATCH_MESSAGE = 'Choose a category that matches the transaction type.';
const SAFE_SAVE_ERROR = 'Unable to save this transaction. Please try again.';

export type TransactionFormInitialValues = {
  accountId?: string;
  amount?: string | number;
  categoryId?: string;
  date?: Date | string;
  note?: string | null;
  type?: TransactionType;
};

type TransactionFormProps = {
  mode: 'create' | 'edit';
  initialValues?: TransactionFormInitialValues;
  onSubmit: (values: TransactionFormOutput) => Promise<void> | void;
  isSaving: boolean;
  onCancel: () => void;
  categories: readonly TransactionCategoryOption[];
};

function getDefaultValues(initialValues?: TransactionFormInitialValues): TransactionFormInput {
  return {
    accountId: initialValues?.accountId ?? '',
    amount: initialValues?.amount === undefined ? '' : String(initialValues.amount),
    categoryId: initialValues?.categoryId ?? '',
    date:
      initialValues?.date instanceof Date
        ? formatTransactionDate(initialValues.date)
        : initialValues?.date ?? formatTransactionDate(new Date()),
    note: initialValues?.note ?? '',
    type: initialValues?.type ?? 'expense',
  };
}

export function TransactionForm({
  mode,
  initialValues,
  onSubmit,
  isSaving,
  onCancel,
  categories,
}: TransactionFormProps) {
  const initialValueKey = JSON.stringify({
    accountId: initialValues?.accountId,
    amount: initialValues?.amount,
    categoryId: initialValues?.categoryId,
    date:
      initialValues?.date instanceof Date
        ? formatTransactionDate(initialValues.date)
        : initialValues?.date,
    note: initialValues?.note,
    type: initialValues?.type,
  });
  const defaults = useMemo(
    () => getDefaultValues(JSON.parse(initialValueKey) as TransactionFormInitialValues),
    [initialValueKey]
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isPending = isSaving || isSubmitting;
  const { clearErrors, control, formState, handleSubmit, reset, setError, setValue } = useForm<
    TransactionFormInput,
    unknown,
    TransactionFormOutput
  >({
    defaultValues: defaults,
    resolver: zodResolver(transactionFormSchema),
  });
  const type = useWatch({ control, name: 'type' });
  const categoryId = useWatch({ control, name: 'categoryId' });
  const amount = useWatch({ control, name: 'amount' });

  useEffect(() => {
    reset(defaults);
  }, [defaults, reset]);

  const selectType = (nextType: TransactionType) => {
    if (nextType === type || isPending) return;

    const selectedCategory = categories.find((category) => category.id === categoryId);
    setValue('type', nextType, { shouldDirty: true, shouldValidate: true });
    if (
      categoryId &&
      (!selectedCategory ||
        selectedCategory.type !== nextType ||
        selectedCategory.archivedAt !== null)
    ) {
      setValue('categoryId', '', { shouldDirty: true });
      setError('categoryId', { message: CATEGORY_TYPE_MISMATCH_MESSAGE, type: 'validate' });
    }
  };

  const submitForm = handleSubmit(async (values) => {
    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } catch {
      setError('root', { message: SAFE_SAVE_ERROR, type: 'server' });
    } finally {
      setIsSubmitting(false);
    }
  });

  const submit = () => (isPending ? Promise.resolve() : submitForm());

  const numericAmount = typeof amount === 'number' ? amount : Number(amount);
  const amountPreview = Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : null;

  return (
    <View className="gap-5">
      <FormField label="Loại giao dịch" errorMessage={formState.errors.type?.message}>
        <View accessibilityRole="radiogroup" className="flex-row gap-2">
          {([
            ['expense', 'Chi'],
            ['income', 'Thu'],
          ] as const).map(([value, label]) => {
            const selected = type === value;
            return (
              <Button
                key={value}
                accessibilityLabel={`Chọn loại ${label}`}
                accessibilityRole="radio"
                accessibilityState={{ disabled: isPending, selected }}
                className="min-h-12 flex-1"
                disabled={isPending}
                onPress={() => selectType(value)}
                variant={selected ? 'default' : 'outline'}>
                <Text>{label}</Text>
              </Button>
            );
          })}
        </View>
      </FormField>

      <FormField label="Danh mục">
        <CategoryPicker
          categories={categories}
          disabled={isPending}
          errorMessage={formState.errors.categoryId?.message}
          onChange={(nextCategoryId) => {
            setValue('categoryId', nextCategoryId, { shouldDirty: true, shouldValidate: true });
            clearErrors('categoryId');
          }}
          type={type}
          value={categoryId}
        />
      </FormField>

      <Controller
        control={control}
        name="amount"
        render={({ field }) => (
          <FormField label="Số tiền" errorMessage={formState.errors.amount?.message}>
            <Input
              accessibilityLabel="Số tiền"
              editable={!isPending}
              keyboardType="numeric"
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              placeholder="0"
              value={String(field.value ?? '')}
            />
            {amountPreview !== null ? <AmountText amount={amountPreview} type={type} /> : null}
          </FormField>
        )}
      />

      <Controller
        control={control}
        name="date"
        render={({ field }) => (
          <FormField label="Ngày giao dịch" errorMessage={formState.errors.date?.message}>
            <Input
              accessibilityLabel="Ngày giao dịch"
              autoCapitalize="none"
              editable={!isPending}
              keyboardType="numbers-and-punctuation"
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              placeholder="YYYY-MM-DD"
              value={String(field.value ?? '')}
            />
          </FormField>
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field }) => (
          <FormField label="Ghi chú" errorMessage={formState.errors.note?.message} helperText="Không bắt buộc">
            <Input
              accessibilityLabel="Ghi chú"
              editable={!isPending}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              placeholder="Ví dụ: Ăn trưa"
              value={field.value ?? ''}
            />
          </FormField>
        )}
      />

      {formState.errors.root?.message ? (
        <Text accessibilityLiveRegion="polite" className="text-destructive text-sm" role="alert">
          {formState.errors.root.message}
        </Text>
      ) : null}

      <View className="flex-row gap-3">
        <Button
          accessibilityLabel="Hủy"
          className="min-h-12 flex-1"
          disabled={isPending}
          onPress={() => {
            if (!isPending) onCancel();
          }}
          variant="outline">
          <Text>Hủy</Text>
        </Button>
        <Button
          accessibilityLabel="Lưu giao dịch"
          accessibilityState={{ busy: isPending, disabled: isPending }}
          className="min-h-12 flex-1"
          disabled={isPending}
          onPress={submit}>
          <Text>{isPending ? 'Đang lưu…' : mode === 'create' ? 'Lưu giao dịch' : 'Cập nhật'}</Text>
        </Button>
      </View>
    </View>
  );
}
