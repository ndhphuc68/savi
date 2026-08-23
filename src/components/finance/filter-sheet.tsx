import { useMemo, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { TransactionType } from '@/domain/balance';
import type { TransactionCategory } from '@/lib/queries/finance-queries';

export type TransactionFilters = {
  type?: TransactionType;
  categoryId?: string;
};

type FilterSheetProps = {
  visible: boolean;
  value: TransactionFilters;
  categories: readonly TransactionCategory[];
  onApply: (filters: TransactionFilters) => void;
  onClose: () => void;
};

const transactionTypes: readonly { value?: TransactionType; label: string }[] = [
  { label: 'Tất cả' },
  { value: 'income', label: 'Thu' },
  { value: 'expense', label: 'Chi' },
];

export function FilterSheet({ visible, value, categories, onApply, onClose }: FilterSheetProps) {
  const draftKey = `${visible ? 'open' : 'closed'}-${value.type ?? 'all'}-${value.categoryId ?? 'all'}`;

  return (
    <FilterSheetDraft
      key={draftKey}
      categories={categories}
      onApply={onApply}
      onClose={onClose}
      value={value}
      visible={visible}
    />
  );
}

function FilterSheetDraft({ visible, value, categories, onApply, onClose }: FilterSheetProps) {
  const [type, setType] = useState<TransactionType | undefined>(value.type);
  const [categoryId, setCategoryId] = useState<string | undefined>(value.categoryId);

  const categoryOptions = useMemo(
    () => categories.filter((category) => !type || category.type === type),
    [categories, type]
  );

  const selectType = (nextType?: TransactionType) => {
    setType(nextType);
    setCategoryId((currentCategoryId) => {
      const currentCategory = categories.find((category) => category.id === currentCategoryId);
      return nextType && currentCategory?.type !== nextType ? undefined : currentCategoryId;
    });
  };

  const reset = () => {
    setType(undefined);
    setCategoryId(undefined);
  };

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="formSheet"
      visible={visible}>
      <SafeAreaView className="flex-1" edges={['top', 'left', 'right', 'bottom']}>
        <ScrollView
          contentContainerClassName="gap-6 p-4 pb-8"
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-xl font-bold" role="heading">
              Bộ lọc
            </Text>
            <Button
              accessibilityLabel="Đóng bộ lọc"
              className="min-h-12 px-3"
              onPress={onClose}
              size="sm"
              variant="ghost">
              <Text>Đóng</Text>
            </Button>
          </View>

          <View className="gap-3">
            <Text className="font-semibold">Loại giao dịch</Text>
            <View className="flex-row flex-wrap gap-2">
              {transactionTypes.map((option) => {
                const selected = option.value === type;
                return (
                  <Button
                    key={option.label}
                    accessibilityLabel={`Lọc giao dịch ${option.label}`}
                    accessibilityState={{ selected }}
                    className="min-h-12 flex-1"
                    onPress={() => selectType(option.value)}
                    variant={selected ? 'default' : 'outline'}>
                    <Text>{option.label}</Text>
                  </Button>
                );
              })}
            </View>
          </View>

          <View className="gap-3">
            <Text className="font-semibold">Danh mục</Text>
            <View className="flex-row flex-wrap gap-2">
              <Button
                accessibilityLabel="Lọc tất cả danh mục"
                accessibilityState={{ selected: !categoryId }}
                className="min-h-12 flex-1"
                onPress={() => setCategoryId(undefined)}
                variant={!categoryId ? 'default' : 'outline'}>
                <Text>Tất cả</Text>
              </Button>
              {categoryOptions.map((category) => {
                const selected = category.id === categoryId;
                return (
                  <Button
                    key={category.id}
                    accessibilityLabel={`Lọc danh mục ${category.name}`}
                    accessibilityState={{ selected }}
                    className="min-h-12 flex-1 basis-[45%]"
                    onPress={() => setCategoryId(category.id)}
                    variant={selected ? 'default' : 'outline'}>
                    <Text numberOfLines={1}>{category.name}</Text>
                  </Button>
                );
              })}
            </View>
          </View>

          <View className="flex-row gap-3">
            <Button
              accessibilityLabel="Đặt lại bộ lọc"
              className="min-h-12 flex-1"
              onPress={reset}
              variant="outline">
              <Text>Đặt lại</Text>
            </Button>
            <Button
              accessibilityLabel="Áp dụng bộ lọc"
              className="min-h-12 flex-1"
              onPress={() => onApply({ categoryId, type })}>
              <Text>Áp dụng</Text>
            </Button>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
