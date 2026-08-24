import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PolarChart, Pie } from 'victory-native';

import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { categories, transactions } from '@/db/schema';
import { t } from '@/lib/i18n/translations';

function ReportsScreenNative() {
  const { data: categoryRows } = useLiveQuery(db.select().from(categories));
  const { data: transactionRows } = useLiveQuery(db.select().from(transactions));

  const totalsByCategory = categoryRows
    .filter((category) => category.type === 'expense')
    .map((category) => {
      const total = transactionRows
        .filter((transaction) => transaction.categoryId === category.id && transaction.type === 'expense')
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);
      return { category: category.name, total };
    })
    .filter((row) => row.total > 0);

  if (totalsByCategory.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center p-4">
        <Text className="text-muted-foreground">Thêm giao dịch để xem báo cáo chi tiêu.</Text>
      </SafeAreaView>
    );
  }

  const pieData = totalsByCategory.map((row, index) => ({
    value: row.total,
    label: row.category,
    color: `hsl(${(index * 67) % 360} 70% 50%)`,
  }));

  return (
    <SafeAreaView className="flex-1 gap-4 p-4">
      <Text accessibilityRole="header" className="text-lg font-medium">
        {t('reports')}
      </Text>
      <Text className="text-muted-foreground">Chi tiêu theo danh mục</Text>
      <PolarChart data={pieData} labelKey="label" valueKey="value" colorKey="color">
        <Pie.Chart />
      </PolarChart>
    </SafeAreaView>
  );
}

export default Platform.OS === 'web' ? WebDbUnsupportedNotice : ReportsScreenNative;
