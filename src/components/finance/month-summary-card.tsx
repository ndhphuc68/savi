import { View } from 'react-native';

import { AmountText } from '@/components/finance/amount-text';
import { Text } from '@/components/ui/text';
import { formatVnd } from '@/lib/format/currency';
import { t } from '@/lib/i18n/translations';

type MonthSummaryCardProps = {
  income: number;
  expense: number;
  net: number;
  month: Date;
};

const monthFormatter = new Intl.DateTimeFormat('vi-VN', {
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
});

export function MonthSummaryCard({ income, expense, net, month }: MonthSummaryCardProps) {
  return (
    <View
      accessibilityLabel={`${t('thisMonth')} ${monthFormatter.format(month)}. ${t('income')} ${income}. ${t(
        'expense'
      )} ${expense}. ${t('net')} ${net}.`}
      className="bg-card border-border gap-4 rounded-lg border p-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="font-semibold">{t('thisMonth')}</Text>
        <Text className="text-muted-foreground capitalize">{monthFormatter.format(month)}</Text>
      </View>
      <View className="gap-3">
        <View className="flex-row items-center justify-between gap-3">
          <Text>{t('income')}</Text>
          <AmountText amount={income} type="income" />
        </View>
        <View className="flex-row items-center justify-between gap-3">
          <Text>{t('expense')}</Text>
          <AmountText amount={expense} type="expense" />
        </View>
        <View className="border-border flex-row items-center justify-between gap-3 border-t pt-3">
          <Text className="font-semibold">{t('net')}</Text>
          <Text className="font-semibold">{formatVnd(net, { signed: true })}</Text>
        </View>
      </View>
    </View>
  );
}
