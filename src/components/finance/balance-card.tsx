import { View } from 'react-native';

import { AmountText } from '@/components/finance/amount-text';
import { Text } from '@/components/ui/text';
import { t } from '@/lib/i18n/translations';

type BalanceCardProps = {
  balance: number;
  accountName: string;
  currency: 'VND' | string;
};

export function BalanceCard({ balance, accountName, currency }: BalanceCardProps) {
  const type = balance >= 0 ? 'income' : 'expense';

  return (
    <View className="bg-card border-border gap-2 rounded-lg border p-4">
      <Text className="text-muted-foreground text-sm">{t('currentBalance')}</Text>
      <AmountText
        accessibilityLabel={`${t('currentBalanceA11y')} ${Math.abs(balance)} ${currency}`}
        amount={Math.abs(balance)}
        size="lg"
        type={type}
      />
      <Text className="text-muted-foreground">{accountName}</Text>
    </View>
  );
}
