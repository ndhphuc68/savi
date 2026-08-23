import { zodResolver } from '@hookform/resolvers/zod';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Controller, useForm } from 'react-hook-form';
import { FlatList, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { accounts, categories, transactions } from '@/db/schema';
import { transactionFormSchema } from '@/lib/validation/transaction-schema';

// Same zod v4 input/output split as `src/app/accounts.tsx` (see Task 6 report):
// `z.coerce.number()` makes the *input* type of `amount` `unknown` while the
// *output* (parsed) type is `number`. Typing `useForm` with the single
// `TransactionFormValues` (output-only) type produces a TS2322/TS2769
// mismatch against `zodResolver`'s inferred `Resolver` type, so we type
// `useForm` with zod's input/output helpers instead.
type TransactionFormInput = z.input<typeof transactionFormSchema>;
type TransactionFormOutput = z.output<typeof transactionFormSchema>;

function TransactionsScreenNative() {
  const { data: accountRows } = useLiveQuery(db.select().from(accounts));
  const { data: categoryRows } = useLiveQuery(db.select().from(categories));
  const { data: transactionRows } = useLiveQuery(db.select().from(transactions));

  const { control, handleSubmit, reset, setError, watch, setValue, formState } = useForm<
    TransactionFormInput,
    unknown,
    TransactionFormOutput
  >({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: { accountId: '', categoryId: '', amount: '', note: '' },
  });

  const selectedAccountId = watch('accountId');
  const selectedCategoryId = watch('categoryId');

  const onSubmit = handleSubmit(async (values) => {
    try {
      await db.insert(transactions).values({ ...values, date: new Date() });
      reset();
    } catch (err) {
      setError('root', {
        message:
          err instanceof Error ? err.message : 'Failed to save transaction. Please try again.',
      });
    }
  });

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView className="flex-1 gap-4 p-4">
        <FlatList
          data={transactionRows}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<Text className="text-muted-foreground">No transactions yet</Text>}
          renderItem={({ item }) => (
            <Card className="mb-2 p-3">
              <Text className="font-medium">{item.amount}</Text>
              {item.note ? <Text className="text-muted-foreground">{item.note}</Text> : null}
            </Card>
          )}
        />

        <Text className="font-medium">Account</Text>
        <ScrollView horizontal contentContainerClassName="gap-2">
          {accountRows.map((account) => (
            <Button
              key={account.id}
              variant={selectedAccountId === account.id ? 'default' : 'outline'}
              onPress={() => setValue('accountId', account.id, { shouldValidate: true })}>
              <Text>{account.name}</Text>
            </Button>
          ))}
        </ScrollView>

        <Text className="font-medium">Category</Text>
        <ScrollView horizontal contentContainerClassName="gap-2">
          {categoryRows.map((category) => (
            <Button
              key={category.id}
              variant={selectedCategoryId === category.id ? 'default' : 'outline'}
              onPress={() => setValue('categoryId', category.id, { shouldValidate: true })}>
              <Text>{category.name}</Text>
            </Button>
          ))}
        </ScrollView>

        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <Input
              placeholder="Amount"
              keyboardType="numeric"
              value={String(field.value)}
              onChangeText={field.onChange}
            />
          )}
        />
        {formState.errors.amount ? (
          <Text className="text-destructive">{formState.errors.amount.message}</Text>
        ) : null}
        <Controller
          control={control}
          name="note"
          render={({ field }) => (
            <Input placeholder="Note (optional)" value={field.value} onChangeText={field.onChange} />
          )}
        />
        {formState.errors.accountId || formState.errors.categoryId ? (
          <Text className="text-destructive">Pick an account and a category above</Text>
        ) : null}
        {formState.errors.root ? (
          <Text className="text-destructive">{formState.errors.root.message}</Text>
        ) : null}
        <Button onPress={onSubmit}>
          <Text>Add transaction</Text>
        </Button>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

// See src/app/accounts.tsx and src/db/client.ts for why web can't use the
// database, and why this is a fixed component choice rather than a
// conditional branch inside one component's body.
export default Platform.OS === 'web' ? WebDbUnsupportedNotice : TransactionsScreenNative;
