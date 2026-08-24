import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  SectionList,
  type SectionListRenderItemInfo,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FilterSheet, type TransactionFilters } from '@/components/finance/filter-sheet';
import { MonthPicker } from '@/components/finance/month-picker';
import { TransactionRow } from '@/components/finance/transaction-row';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { accounts, categories, transactions } from '@/db/schema';
import { deleteTransaction } from '@/domain/transaction-service';
import { getCurrentUtcMonthStart } from '@/lib/date/utc';
import {
  getPrimaryAccount,
  listTransactionCategories,
  listTransactions,
  type TransactionListItem,
} from '@/lib/queries/finance-queries';

type TransactionSection = {
  title: string;
  data: TransactionListItem[];
};

const dayFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  weekday: 'long',
});

// Expo Router's generated type file is currently absent, so it does not know
// about this existing root-stack screen even though the runtime route exists.
const transactionFormRoute = '/transaction-form' as never;

function getDateKey(date: Date) {
  return `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
}

export function groupTransactionsByDate(rows: readonly TransactionListItem[]): TransactionSection[] {
  const sections: TransactionSection[] = [];
  let currentDateKey: string | undefined;

  for (const row of rows) {
    const dateKey = getDateKey(row.date);
    if (dateKey !== currentDateKey) {
      sections.push({ data: [], title: dayFormatter.format(row.date) });
      currentDateKey = dateKey;
    }
    sections[sections.length - 1].data.push(row);
  }

  return sections;
}

function TransactionsScreenNative() {
  const router = useRouter();
  const [month, setMonth] = useState(() => getCurrentUtcMonthStart());
  const [filters, setFilters] = useState<TransactionFilters>({});
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [categoryOptions, setCategoryOptions] = useState<Awaited<ReturnType<typeof listTransactionCategories>>>([]);
  const [transactionRows, setTransactionRows] = useState<TransactionListItem[]>([]);

  // These small live queries are invalidation signals only. All displayed data
  // comes from the finance query layer, while service writes elsewhere cause a
  // new signal and therefore a fresh, joined list query here.
  const { error: accountWatchError, updatedAt: accountsUpdatedAt } = useLiveQuery(
    db.select({ id: accounts.id }).from(accounts)
  );
  const { error: categoryWatchError, updatedAt: categoriesUpdatedAt } = useLiveQuery(
    db.select({ id: categories.id }).from(categories)
  );
  const { error: transactionWatchError, updatedAt: transactionsUpdatedAt } = useLiveQuery(
    db.select({ id: transactions.id }).from(transactions)
  );

  useEffect(() => {
    let isCurrent = true;

    const load = async () => {
      setIsLoading(true);
      setLoadError(false);
      try {
        const account = await getPrimaryAccount();
        const nextCategoryOptions = await listTransactionCategories();
        const nextTransactionRows = account
          ? await listTransactions({ accountId: account.id, month, ...filters })
          : [];

        if (isCurrent) {
          setCategoryOptions(nextCategoryOptions);
          setTransactionRows(nextTransactionRows);
        }
      } catch {
        if (isCurrent) setLoadError(true);
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    void load();
    return () => {
      isCurrent = false;
    };
  }, [accountsUpdatedAt, categoriesUpdatedAt, filters, month, refreshVersion, transactionsUpdatedAt]);

  const sections = useMemo(() => groupTransactionsByDate(transactionRows), [transactionRows]);

  const openTransaction = useCallback(
    (id: string) => {
      router.push({ pathname: transactionFormRoute, params: { id } } as never);
    },
    [router]
  );

  const openNewTransaction = useCallback(() => {
    router.push(transactionFormRoute);
  }, [router]);

  const removeTransaction = useCallback(async (id: string) => {
    setDeleteError(false);
    try {
      await deleteTransaction(id);
      setRefreshVersion((version) => version + 1);
    } catch {
      setDeleteError(true);
    }
  }, []);

  const confirmDelete = useCallback(
    (id: string) => {
      Alert.alert('Xóa giao dịch?', 'Bạn có chắc muốn xóa giao dịch này không?', [
        { style: 'cancel', text: 'Hủy' },
        {
          onPress: () => {
            void removeTransaction(id);
          },
          style: 'destructive',
          text: 'Xóa',
        },
      ]);
    },
    [removeTransaction]
  );

  const renderItem = useCallback(
    ({ item }: SectionListRenderItemInfo<TransactionListItem, TransactionSection>) => (
      <TransactionRow
        accountName={item.accountName}
        categoryIcon={item.categoryIcon}
        categoryName={item.categoryName}
        date={item.date}
        displayNote={item.displayNote}
        id={item.id}
        onDelete={confirmDelete}
        onPress={openTransaction}
        signedAmount={item.signedAmount}
        type={item.type}
      />
    ),
    [confirmDelete, openTransaction]
  );

  if (accountWatchError || categoryWatchError || transactionWatchError || loadError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-2 p-4">
        <Text className="text-center text-lg font-semibold">Không thể tải giao dịch</Text>
        <Text className="text-center text-muted-foreground">Vui lòng thử lại sau.</Text>
      </SafeAreaView>
    );
  }

  if (isLoading || !accountsUpdatedAt || !categoriesUpdatedAt || !transactionsUpdatedAt) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-3 p-4">
        <ActivityIndicator />
        <Text className="text-muted-foreground">Đang tải giao dịch…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1" edges={['top', 'left', 'right', 'bottom']}>
      <SectionList
        contentContainerClassName="pb-6"
        contentInsetAdjustmentBehavior="automatic"
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <View className="items-center gap-4 px-6 py-12">
            <Text className="text-center text-muted-foreground">
              Chưa có giao dịch nào trong tháng này.
            </Text>
            <Button accessibilityLabel="Thêm giao dịch" className="min-h-12" onPress={openNewTransaction}>
              <Text>Thêm giao dịch</Text>
            </Button>
          </View>
        }
        ListHeaderComponent={
          <View className="gap-4 px-4 pb-4 pt-2">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-1">
                <Text className="text-2xl font-bold" role="heading">
                  Giao dịch
                </Text>
                <Text className="text-muted-foreground">Theo dõi các khoản thu và chi của bạn.</Text>
              </View>
              <Button accessibilityLabel="Thêm giao dịch mới" className="min-h-12" onPress={openNewTransaction}>
                <Text>Thêm</Text>
              </Button>
            </View>
            <MonthPicker onChange={setMonth} value={month} />
            <Button
              accessibilityLabel="Mở bộ lọc giao dịch"
              className="min-h-12"
              onPress={() => setIsFilterOpen(true)}
              variant="outline">
              <Text>{filters.type || filters.categoryId ? 'Bộ lọc đang áp dụng' : 'Bộ lọc'}</Text>
            </Button>
            {deleteError ? (
              <Text accessibilityLiveRegion="polite" className="text-destructive" role="alert">
                Unable to delete this transaction. Please try again.
              </Text>
            ) : null}
          </View>
        }
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <View className="bg-background border-border border-b px-4 py-2">
            <Text className="text-muted-foreground text-sm font-semibold capitalize">{section.title}</Text>
          </View>
        )}
        sections={sections}
        stickySectionHeadersEnabled={false}
      />
      <FilterSheet
        categories={categoryOptions}
        onApply={(nextFilters) => {
          setFilters(nextFilters);
          setIsFilterOpen(false);
        }}
        onClose={() => setIsFilterOpen(false)}
        value={filters}
        visible={isFilterOpen}
      />
    </SafeAreaView>
  );
}

export default Platform.OS === 'web' ? WebDbUnsupportedNotice : TransactionsScreenNative;
