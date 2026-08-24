import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import type { TransactionType } from '@/domain/balance';
import {
  archiveCategory,
  createCategory,
  deleteUnusedCategory,
  updateCategory,
  type Category,
} from '@/domain/category-service';
import { t } from '@/lib/i18n/translations';

export type ManagedCategory = Category & {
  transactionCount?: number;
};

type CategoryManagementProps = {
  categories: readonly ManagedCategory[];
  onChanged: () => void;
};

const types: readonly { value: TransactionType; labelKey: 'income' | 'expense' }[] = [
  { value: 'expense', labelKey: 'expense' },
  { value: 'income', labelKey: 'income' },
];

export function CategoryManagement({ categories, onChanged }: CategoryManagementProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('tag');
  const [type, setType] = useState<TransactionType>('expense');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setIcon('tag');
    setType('expense');
    setEditingCategoryId(null);
  };

  const save = async () => {
    setError(null);
    try {
      if (editingCategoryId) {
        await updateCategory(editingCategoryId, { name, icon, type });
      } else {
        await createCategory({ name, icon, type });
      }
      resetForm();
      onChanged();
    } catch {
      setError(t('cannotSaveCategory'));
    }
  };

  const edit = (category: ManagedCategory) => {
    setEditingCategoryId(category.id);
    setName(category.name);
    setIcon(category.icon);
    setType(category.type);
    setError(null);
  };

  const remove = (category: Category) => {
    Alert.alert(t('deleteCategoryTitle'), t('deleteCategoryMessage'), [
      { style: 'cancel', text: t('cancel') },
      {
        style: 'destructive',
        text: t('delete'),
        onPress: async () => {
          setError(null);
          try {
            await deleteUnusedCategory(category.id);
            onChanged();
          } catch {
            setError(t('cannotDeleteCategory'));
          }
        },
      },
    ]);
  };

  const archive = async (category: Category) => {
    setError(null);
    try {
      await archiveCategory(category.id);
      onChanged();
    } catch {
      setError(t('cannotArchiveCategory'));
    }
  };

  return (
    <View className="bg-card border-border gap-4 rounded-lg border p-3">
      <Text className="font-medium">{t('categories')}</Text>
      {error ? (
        <Text accessibilityLiveRegion="polite" className="text-destructive" role="alert">
          {error}
        </Text>
      ) : null}
      <View className="gap-2">
        <Text>{editingCategoryId ? 'Sửa danh mục' : t('createCategory')}</Text>
        <Input accessibilityLabel={t('categoryName')} placeholder={t('categoryName')} value={name} onChangeText={setName} />
        <Input accessibilityLabel={t('categoryIcon')} placeholder={t('categoryIcon')} value={icon} onChangeText={setIcon} />
        <View className="flex-row gap-2">
          {types.map((option) => {
            const label = t(option.labelKey);
            return (
              <Button
                key={option.value}
                accessibilityLabel={t('chooseCategoryType', undefined, { type: label })}
                accessibilityState={{ selected: type === option.value }}
                className="min-h-12 flex-1"
                onPress={() => setType(option.value)}
                variant={type === option.value ? 'default' : 'outline'}>
                <Text>{label}</Text>
              </Button>
            );
          })}
        </View>
        <Button accessibilityLabel={t('saveCategory')} className="min-h-12" onPress={save}>
          <Text>{t('saveCategory')}</Text>
        </Button>
      </View>
      <View className="gap-2">
        {categories.map((category) => (
          <View key={category.id} className="border-border flex-row items-center gap-2 border-t pt-2">
            <View className="min-w-0 flex-1">
              <Text className="font-medium" numberOfLines={1}>
                {category.icon} {category.name}
              </Text>
              <Text className="text-muted-foreground text-sm">
                {category.type === 'income' ? t('income') : t('expense')}
                {category.archivedAt ? ` - ${t('archived')}` : ''}
                {category.isSystem ? ` - ${t('system')}` : ''}
              </Text>
            </View>
            {!category.isSystem && !category.archivedAt && (category.transactionCount ?? 0) === 0 ? (
              <>
                <Button
                  accessibilityLabel={`Sửa ${category.name}`}
                  className="min-h-11 px-3"
                  onPress={() => edit(category)}
                  size="sm"
                  variant="outline">
                  <Text>Sửa</Text>
                </Button>
                <Button
                  accessibilityLabel={`${t('delete')} ${category.name}`}
                  className="min-h-11 px-3"
                  onPress={() => remove(category)}
                  size="sm"
                  variant="ghost">
                  <Text>{t('delete')}</Text>
                </Button>
              </>
            ) : null}
            {!category.isSystem && !category.archivedAt && (category.transactionCount ?? 0) > 0 ? (
              <Button
                accessibilityLabel={`${t('archive')} ${category.name}`}
                className="min-h-11 px-3"
                onPress={() => void archive(category)}
                size="sm"
                variant="outline">
                <Text>{t('archive')}</Text>
              </Button>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}
