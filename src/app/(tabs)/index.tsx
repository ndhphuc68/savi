import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BalanceCard } from '@/components/finance/balance-card';
import { MonthSummaryCard } from '@/components/finance/month-summary-card';
import { TransactionRow } from '@/components/finance/transaction-row';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { accounts, transactions } from '@/db/schema';
import { getCurrentUtcMonthStart } from '@/lib/date/utc';
import { t } from '@/lib/i18n/translations';
import {
  getMonthSummary,
  getPrimaryAccount,
  listRecentTransactions,
  type Account,
  type TransactionListItem,
} from '@/lib/queries/finance-queries';

const transactionFormRoute = '/transaction-form' as never;

function OverviewScreenNative() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [summary, setSummary] = useState({ income: 0, expense: 0, net: 0 });
  const [recentTransactions, setRecentTransactions] = useState<TransactionListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const month = useMemo(() => getCurrentUtcMonthStart(), []);
  const { updatedAt: accountsUpdatedAt, error: accountsError } = useLiveQuery(
    db.select({ id: accounts.id }).from(accounts)
  );
  const { updatedAt: transactionsUpdatedAt, error: transactionsError } = useLiveQuery(
    db.select({ id: transactions.id }).from(transactions)
  );

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      setIsLoading(true);
      setHasError(false);
      try {
        const primaryAccount = await getPrimaryAccount();
        const nextSummary = primaryAccount
          ? await getMonthSummary(primaryAccount.id, month)
          : { income: 0, expense: 0, net: 0 };
        const nextRecent = primaryAccount ? await listRecentTransactions(primaryAccount.id, 5) : [];
        if (isCurrent) {
          setAccount(primaryAccount);
          setSummary(nextSummary);
          setRecentTransactions(nextRecent);
        }
      } catch {
        if (isCurrent) setHasError(true);
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    void load();
    return () => {
      isCurrent = false;
    };
  }, [accountsUpdatedAt, month, transactionsUpdatedAt]);

  if (accountsError || transactionsError || hasError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-2 p-4">
        <Text className="text-center text-lg font-semibold">{t('cannotLoadOverview')}</Text>
        <Text className="text-center text-muted-foreground">{t('tryAgainLater')}</Text>
      </SafeAreaView>
    );
  }

  if (isLoading || !accountsUpdatedAt || !transactionsUpdatedAt) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-3 p-4">
        <ActivityIndicator />
        <Text className="text-muted-foreground">{t('loadingOverview')}</Text>
      </SafeAreaView>
    );
  }

  if (!account) return null;

  return (
    <SafeAreaView className="flex-1" edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerClassName="gap-4 p-4 pb-8" contentInsetAdjustmentBehavior="automatic">
        <Text accessibilityRole="header" className="text-2xl font-bold">
          {t('overview')}
        </Text>
        <BalanceCard accountName={account.name} balance={account.balance} currency={account.currency} />
        <MonthSummaryCard {...summary} month={month} />
        <View className="gap-2">
          <Text className="font-semibold">{t('recentTransactions')}</Text>
          {recentTransactions.length === 0 ? (
            <Text className="text-muted-foreground">{t('noTransactionsYet')}</Text>
          ) : (
            recentTransactions.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                accountName={transaction.accountName}
                categoryIcon={transaction.categoryIcon}
                categoryName={transaction.categoryName}
                date={transaction.date}
                displayNote={transaction.displayNote}
                id={transaction.id}
                onDelete={() => undefined}
                onPress={(id) => router.push({ pathname: transactionFormRoute, params: { id } } as never)}
                signedAmount={transaction.signedAmount}
                type={transaction.type}
              />
            ))
          )}
        </View>
        <Button accessibilityLabel={t('addTransaction')} className="min-h-12" onPress={() => router.push(transactionFormRoute)}>
          <Text>{t('addTransaction')}</Text>
        </Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const HomeScreen = Platform.OS === 'web' ? WebDbUnsupportedNotice : OverviewScreenNative;

export default function IndexScreen() {
  return <HomeScreen />;
}
