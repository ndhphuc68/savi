import { zodResolver } from '@hookform/resolvers/zod';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Controller, useForm } from 'react-hook-form';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { accounts, transactions } from '@/db/schema';
import { accountFormSchema } from '@/lib/validation/account-schema';
import { useLockStore } from '@/stores/lock-store';

// z.coerce.number().default(0) makes the *input* type of `balance` `unknown`
// while the *output* (parsed) type is `number`. react-hook-form's `useForm`
// needs the raw (input) shape for field values and the parsed (output) shape
// for the submit handler, so we type it with zod's input/output helpers
// instead of the single `AccountFormValues` (output-only) type the brief
// suggested — using only the output type there causes a TS2322/TS2769
// mismatch against `zodResolver`'s inferred `Resolver` type.
type AccountFormInput = z.input<typeof accountFormSchema>;
type AccountFormOutput = z.output<typeof accountFormSchema>;

function SecuritySection() {
  const isLockEnabled = useLockStore((state) => state.isLockEnabled);
  const setLockEnabled = useLockStore((state) => state.setLockEnabled);

  return (
    <Card className="gap-2 p-3">
      <Text className="font-medium">Security</Text>
      <Text className="text-muted-foreground">
        App lock is currently {isLockEnabled ? 'on' : 'off'}. When on, Savi requires biometric
        authentication (or your device passcode) to open.
      </Text>
      <Button variant="outline" onPress={() => setLockEnabled(!isLockEnabled)}>
        <Text>{isLockEnabled ? 'Turn off app lock' : 'Turn on app lock'}</Text>
      </Button>
    </Card>
  );
}

function AccountsScreenNative() {
  const { data } = useLiveQuery(db.select().from(accounts));
  const { data: transactionRows } = useLiveQuery(db.select().from(transactions));
  const { control, handleSubmit, reset, setError, formState } = useForm<
    AccountFormInput,
    unknown,
    AccountFormOutput
  >({
    resolver: zodResolver(accountFormSchema),
    defaultValues: { name: '', balance: '', currency: 'VND' },
  });

  // `accounts.balance` is only the *starting* balance set at creation time —
  // it's never updated as transactions accumulate, so it would otherwise be
  // a second, permanently-stale source of truth. Derive the displayed
  // balance instead: starting balance + sum of that account's transactions.
  const balanceByAccountId = new Map<string, number>();
  for (const transaction of transactionRows) {
    balanceByAccountId.set(
      transaction.accountId,
      (balanceByAccountId.get(transaction.accountId) ?? 0) + transaction.amount
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      await db.insert(accounts).values(values);
      reset();
    } catch (err) {
      setError('root', {
        message: err instanceof Error ? err.message : 'Failed to save account. Please try again.',
      });
    }
  });

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 gap-4 p-4">
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<Text className="text-muted-foreground">No accounts yet</Text>}
          renderItem={({ item }) => (
            <Card className="mb-2 p-3">
              <Text className="font-medium">{item.name}</Text>
              <Text className="text-muted-foreground">
                {item.balance + (balanceByAccountId.get(item.id) ?? 0)} {item.currency}
              </Text>
            </Card>
          )}
        />
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <Input placeholder="Account name" value={field.value} onChangeText={field.onChange} />
          )}
        />
        {formState.errors.name ? (
          <Text className="text-destructive">{formState.errors.name.message}</Text>
        ) : null}
        <Controller
          control={control}
          name="balance"
          render={({ field }) => (
            <Input
              placeholder="Starting balance"
              keyboardType="numeric"
              value={String(field.value)}
              onChangeText={field.onChange}
            />
          )}
        />
        {formState.errors.balance ? (
          <Text className="text-destructive">{formState.errors.balance.message}</Text>
        ) : null}
        {formState.errors.root ? (
          <Text className="text-destructive">{formState.errors.root.message}</Text>
        ) : null}
        <Button onPress={onSubmit}>
          <Text>Add account</Text>
        </Button>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

// The app-lock toggle needs to be reachable from the UI on every platform
// (not just native, where the rest of this screen works) — it doesn't touch
// `db` at all, so it renders unconditionally here, above whichever body
// (native list+form, or the web-unsupported notice) `Platform.OS` picks.
// Platform.OS never changes during the app's lifetime, so picking the body
// component this way (rather than branching inside a single component,
// before its hooks run) keeps each rendered component's hook calls
// unconditional. See src/db/client.ts for why web can't use the database.
const AccountsScreenBody = Platform.OS === 'web' ? WebDbUnsupportedNotice : AccountsScreenNative;

export default function AccountsScreen() {
  return (
    <View className="flex-1">
      <SafeAreaView edges={['top']} className="px-4 pt-4">
        <SecuritySection />
      </SafeAreaView>
      <AccountsScreenBody />
    </View>
  );
}
