import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PolarChart, Pie } from 'victory-native';

import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { categories, transactions } from '@/db/schema';

function ReportsScreenNative() {
  const { data: categoryRows } = useLiveQuery(db.select().from(categories));
  const { data: transactionRows } = useLiveQuery(db.select().from(transactions));

  const totalsByCategory = categoryRows
    // Only expense categories count as "spending" — an income category like
    // Salary would otherwise show up as a dominant slice of the pie chart.
    .filter((category) => category.type === 'expense')
    .map((category) => {
      const total = transactionRows
        .filter((transaction) => transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);
      return { category: category.name, total };
    })
    .filter((row) => row.total > 0);

  if (totalsByCategory.length === 0) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center p-4">
        <Text className="text-muted-foreground">
          Add a transaction to see your spending breakdown here.
        </Text>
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
      <Text className="text-lg font-medium">Spending by category</Text>
      <PolarChart data={pieData} labelKey="label" valueKey="value" colorKey="color">
        <Pie.Chart />
      </PolarChart>
    </SafeAreaView>
  );
}

// See src/app/accounts.tsx and src/db/client.ts for why web can't use the
// database, and why this is a fixed component choice rather than a
// conditional branch inside one component's body.
export default Platform.OS === 'web' ? WebDbUnsupportedNotice : ReportsScreenNative;
