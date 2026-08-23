import { asc, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  TransactionForm,
  type TransactionFormInitialValues,
} from '@/components/finance/transaction-form';
import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { accounts, categories, transactions } from '@/db/schema';
import { createTransaction, updateTransaction } from '@/domain/transaction-service';

function TransactionFormScreenNative() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const transactionId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [isSaving, setIsSaving] = useState(false);
  const { data: accountRows, error: accountError, updatedAt: accountsUpdatedAt } = useLiveQuery(
    db.select({ id: accounts.id }).from(accounts).orderBy(asc(accounts.createdAt), asc(accounts.id))
  );
  const { data: categoryRows, error: categoryError, updatedAt: categoriesUpdatedAt } = useLiveQuery(
    db.select().from(categories).where(isNull(categories.archivedAt)).orderBy(asc(categories.name))
  );
  const { data: transactionRows, error: transactionError, updatedAt: transactionsUpdatedAt } = useLiveQuery(
    db.select().from(transactions).where(eq(transactions.id, transactionId ?? ''))
  );
  const transaction = transactionRows[0];
  const isEdit = Boolean(transactionId);
  const initialValues = useMemo<TransactionFormInitialValues | undefined>(() => {
    if (isEdit && !transaction) return undefined;
    if (transaction) {
      return {
        accountId: transaction.accountId,
        amount: transaction.amount,
        categoryId: transaction.categoryId,
        date: transaction.date,
        note: transaction.note,
        type: transaction.type,
      };
    }
    return { accountId: accountRows[0]?.id };
  }, [accountRows, isEdit, transaction]);

  const close = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/transactions');
  };

  if (accountError || categoryError || transactionError) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-2 p-4">
        <Text className="text-center text-lg font-semibold">Không thể mở biểu mẫu</Text>
        <Text className="text-center text-muted-foreground">
          Vui lòng đóng màn hình này và thử lại.
        </Text>
      </SafeAreaView>
    );
  }

  if (!accountsUpdatedAt || !categoriesUpdatedAt || !transactionsUpdatedAt) {
    return (
      <View className="flex-1 items-center justify-center gap-3">
        <ActivityIndicator />
        <Text className="text-muted-foreground">Đang tải biểu mẫu…</Text>
      </View>
    );
  }

  if (accountRows.length === 0 || (isEdit && !transaction)) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-3 p-4">
        <Text className="text-center text-lg font-semibold">
          {isEdit ? 'Không tìm thấy giao dịch' : 'Chưa có tài khoản'}
        </Text>
        <Text className="text-center text-muted-foreground">
          {isEdit
            ? 'Giao dịch này có thể đã bị xóa.'
            : 'Hãy hoàn tất thiết lập tài khoản trước khi thêm giao dịch.'}
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} className="flex-1">
        <ScrollView
          contentContainerClassName="gap-6 p-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View className="gap-1">
            <Text className="text-2xl font-bold">
              {isEdit ? 'Chỉnh sửa giao dịch' : 'Thêm giao dịch'}
            </Text>
            <Text className="text-muted-foreground">
              {isEdit ? 'Cập nhật thông tin giao dịch của bạn.' : 'Ghi lại khoản thu hoặc chi hôm nay.'}
            </Text>
          </View>
          <TransactionForm
            categories={categoryRows}
            initialValues={initialValues}
            isSaving={isSaving}
            mode={isEdit ? 'edit' : 'create'}
            onCancel={close}
            onSubmit={async (values) => {
              setIsSaving(true);
              try {
                if (isEdit && transactionId) {
                  await updateTransaction(transactionId, values);
                } else {
                  await createTransaction(values);
                }
                close();
              } finally {
                setIsSaving(false);
              }
            }}
          />
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

// sqlite is intentionally unavailable on web; keep this route consistent with
// every other database-backed screen rather than importing the client there.
export default Platform.OS === 'web' ? WebDbUnsupportedNotice : TransactionFormScreenNative;
