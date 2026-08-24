import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { addUtcMonths, getUtcMonthStart } from '@/lib/date/utc';

type MonthPickerProps = {
  value: Date;
  onChange: (month: Date) => void;
  disabled?: boolean;
};

const monthFormatter = new Intl.DateTimeFormat('vi-VN', {
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
});

function getMonthStart(date: Date) {
  return getUtcMonthStart(date);
}

export function MonthPicker({ value, onChange, disabled = false }: MonthPickerProps) {
  const changeMonth = (offset: number) => {
    onChange(addUtcMonths(value, offset));
  };

  const label = monthFormatter.format(value);

  return (
    <View className="bg-card border-border flex-row items-center justify-between rounded-2xl border p-2">
      <Button
        accessibilityLabel="Chọn tháng trước"
        accessibilityState={{ disabled }}
        className="min-h-12 px-3"
        disabled={disabled}
        onPress={() => changeMonth(-1)}
        size="sm"
        variant="ghost">
        <Text>Trước</Text>
      </Button>
      <Text accessibilityLabel={`Tháng đã chọn ${label}`} className="font-semibold capitalize" role="heading">
        {label}
      </Text>
      <Button
        accessibilityLabel="Chọn tháng sau"
        accessibilityState={{ disabled }}
        className="min-h-12 px-3"
        disabled={disabled}
        onPress={() => changeMonth(1)}
        size="sm"
        variant="ghost">
        <Text>Sau</Text>
      </Button>
    </View>
  );
}

export { getMonthStart };
