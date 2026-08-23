import type { TransactionType } from '@/domain/balance';
import { formatVnd } from '@/lib/format/currency';
import { cn } from '@/lib/utils';

import { Text } from '@/components/ui/text';

type AmountTextProps = {
  amount: number;
  type: TransactionType;
  size?: 'sm' | 'md' | 'lg';
  accessibilityLabel?: string;
};

const sizeClassNames = {
  sm: 'text-sm',
  md: 'text-base font-semibold',
  lg: 'text-2xl font-bold',
} as const;

export function AmountText({ amount, type, size = 'md', accessibilityLabel }: AmountTextProps) {
  const signedAmount = type === 'income' ? Math.abs(amount) : -Math.abs(amount);
  const label = accessibilityLabel ?? `${type === 'income' ? 'Thu' : 'Chi'} ${formatVnd(signedAmount, { signed: true })}`;

  return (
    <Text
      accessibilityLabel={label}
      className={cn(
        sizeClassNames[size],
        type === 'income' ? 'text-emerald-700 dark:text-emerald-300' : 'text-orange-700 dark:text-orange-300'
      )}>
      {formatVnd(signedAmount, { signed: true })}
    </Text>
  );
}
