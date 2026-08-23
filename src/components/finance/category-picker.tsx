import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { TransactionType } from '@/domain/balance';

export type TransactionCategoryOption = {
  id: string;
  name: string;
  icon: string;
  type: TransactionType;
  archivedAt: Date | null;
};

type CategoryPickerProps = {
  type: TransactionType;
  value?: string;
  onChange: (id: string) => void;
  categories: readonly TransactionCategoryOption[];
  errorMessage?: string;
  disabled?: boolean;
};

export function CategoryPicker({
  type,
  value,
  onChange,
  categories,
  errorMessage,
  disabled = false,
}: CategoryPickerProps) {
  const activeCategories = categories.filter(
    (category) => category.type === type && category.archivedAt === null
  );

  if (activeCategories.length === 0) {
    return (
      <View className="rounded-xl border border-dashed border-border p-3">
        <Text className="text-muted-foreground text-sm">No active categories are available for this type.</Text>
        {errorMessage ? (
          <Text accessibilityLiveRegion="polite" className="text-destructive mt-1 text-sm" role="alert">
            {errorMessage}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View className="gap-2">
      <View className="flex-row flex-wrap gap-2">
        {activeCategories.map((category) => {
          const selected = category.id === value;
          return (
            <Button
              key={category.id}
              accessibilityLabel={`Chọn danh mục ${category.name}`}
              accessibilityState={{ disabled, selected }}
              className="min-h-12 flex-1 basis-[45%]"
              disabled={disabled}
              onPress={() => onChange(category.id)}
              variant={selected ? 'default' : 'outline'}>
              <Text numberOfLines={1}>{category.name}</Text>
            </Button>
          );
        })}
      </View>
      {errorMessage ? (
        <Text accessibilityLiveRegion="polite" className="text-destructive text-sm" role="alert">
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}
