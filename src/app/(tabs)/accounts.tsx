import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BalanceCard } from '@/components/finance/balance-card';
import { CategoryManagement, type ManagedCategory } from '@/components/finance/category-management';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db, sqliteDb } from '@/db/client';
import { categories } from '@/db/schema';
import { t } from '@/lib/i18n/translations';
import { getPrimaryAccount, type Account } from '@/lib/queries/finance-queries';
import { useLockStore } from '@/stores/lock-store';

type CategoryRow = {
  id: string;
  name: string;
  icon: string;
  type: 'income' | 'expense';
  isSystem: number;
  archivedAt: number | null;
  transactionCount: number;
};

function SecuritySection() {
  const isLockEnabled = useLockStore((state) => state.isLockEnabled);
  const setLockEnabled = useLockStore((state) => state.setLockEnabled);

  return (
    <View className="bg-card border-border gap-2 rounded-lg border p-3">
      <Text className="font-medium">{t('security')}</Text>
      <Text className="text-muted-foreground">
        {t('appLockStatus', undefined, { status: isLockEnabled ? t('enabled') : t('disabled') })}
      </Text>
      <Button variant="outline" onPress={() => setLockEnabled(!isLockEnabled)}>
        <Text>{isLockEnabled ? t('disableAppLock') : t('enableAppLock')}</Text>
      </Button>
    </View>
  );
}

function listCategories(): ManagedCategory[] {
  return sqliteDb
    .getAllSync<CategoryRow>(
      `SELECT
        categories.id,
        categories.name,
        categories.icon,
        categories.type,
        categories.is_system AS isSystem,
        categories.archived_at AS archivedAt,
        COUNT(transactions.id) AS transactionCount
      FROM categories
      LEFT JOIN transactions ON transactions.category_id = categories.id
      GROUP BY categories.id
      ORDER BY categories.archived_at IS NOT NULL ASC, categories.type ASC, categories.name ASC`
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      type: row.type,
      isSystem: Boolean(row.isSystem),
      archivedAt: row.archivedAt === null ? null : new Date(row.archivedAt),
      transactionCount: row.transactionCount,
    }));
}

function AccountsScreenNative() {
  const [account, setAccount] = useState<Account | null>(null);
  const [categoryRows, setCategoryRows] = useState<ManagedCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const { updatedAt, error } = useLiveQuery(db.select({ id: categories.id }).from(categories));

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      setIsLoading(true);
      setHasError(false);
      try {
        const nextAccount = await getPrimaryAccount();
        const nextCategories = listCategories();
        if (isCurrent) {
          setAccount(nextAccount);
          setCategoryRows(nextCategories);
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
  }, [updatedAt, refreshVersion]);

  if (error || hasError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-2 p-4">
        <Text className="text-center text-lg font-semibold">{t('cannotLoadAccount')}</Text>
        <Text className="text-center text-muted-foreground">{t('tryAgainLater')}</Text>
      </SafeAreaView>
    );
  }

  if (isLoading || !updatedAt) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-3 p-4">
        <ActivityIndicator />
        <Text className="text-muted-foreground">{t('loadingAccount')}</Text>
      </SafeAreaView>
    );
  }

  return (
    <ScrollView contentContainerClassName="gap-4 p-4 pb-8" contentInsetAdjustmentBehavior="automatic">
      <Text accessibilityRole="header" className="text-2xl font-bold">
        {t('accounts')}
      </Text>
      {account ? (
        <BalanceCard accountName={account.name} balance={account.balance} currency={account.currency} />
      ) : null}
      <SecuritySection />
      <CategoryManagement categories={categoryRows} onChanged={() => setRefreshVersion((version) => version + 1)} />
    </ScrollView>
  );
}

const AccountsScreenBody = Platform.OS === 'web' ? WebDbUnsupportedNotice : AccountsScreenNative;

export default function AccountsScreen() {
  return (
    <View className="flex-1">
      <SafeAreaView edges={['top']} />
      <AccountsScreenBody />
    </View>
  );
}
