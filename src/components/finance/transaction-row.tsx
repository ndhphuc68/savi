import { SymbolView } from 'expo-symbols';
import { type ComponentProps, memo, useCallback } from 'react';
import { View } from 'react-native';

import { AmountText } from '@/components/finance/amount-text';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { TransactionType } from '@/domain/balance';

type TransactionRowProps = {
  id: string;
  categoryName: string;
  categoryIcon: string;
  displayNote: string;
  accountName: string;
  date: Date;
  signedAmount: number;
  type: TransactionType;
  onPress: (id: string) => void;
  onDelete: (id: string) => void;
};

type SymbolName = ComponentProps<typeof SymbolView>['name'];

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

const categorySymbols: Record<string, SymbolName> = {
  archive: { ios: 'archivebox', android: 'archive', web: 'archive' },
  banknote: { ios: 'banknote', android: 'payments', web: 'payments' },
  car: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' },
  utensils: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  wallet: { ios: 'wallet.pass', android: 'account_balance_wallet', web: 'account_balance_wallet' },
};

const defaultCategorySymbol: SymbolName = { ios: 'tag', android: 'sell', web: 'sell' };

export const TransactionRow = memo(function TransactionRow({
  id,
  categoryName,
  categoryIcon,
  displayNote,
  accountName,
  date,
  signedAmount,
  type,
  onPress,
  onDelete,
}: TransactionRowProps) {
  const openTransaction = useCallback(() => onPress(id), [id, onPress]);
  const deleteTransaction = useCallback(() => onDelete(id), [id, onDelete]);
  const metadata = `${dateFormatter.format(date)} · ${accountName}`;

  return (
    <View className="bg-card border-border flex-row items-center gap-2 border-b px-4 py-3">
      <Button
        accessibilityLabel={`Sửa giao dịch ${displayNote}`}
        className="min-h-12 flex-1 justify-start px-0"
        onPress={openTransaction}
        variant="ghost">
        <View className="flex-row items-center gap-3">
          <View className="bg-muted h-12 w-12 items-center justify-center rounded-xl">
            <SymbolView accessible={false} name={categorySymbols[categoryIcon] ?? defaultCategorySymbol} size={20} />
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <Text className="font-semibold" numberOfLines={1}>
              {displayNote}
            </Text>
            <Text className="text-muted-foreground text-sm" numberOfLines={1}>
              {categoryName} · {metadata}
            </Text>
          </View>
        </View>
      </Button>
      <View className="items-end gap-1">
        <AmountText amount={signedAmount} size="sm" type={type} />
        <Button
          accessibilityLabel={`Xóa giao dịch ${displayNote}`}
          className="min-h-12 px-3"
          onPress={deleteTransaction}
          size="sm"
          variant="ghost">
          <Text>Xóa</Text>
        </Button>
      </View>
    </View>
  );
});
