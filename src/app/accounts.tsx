import { zodResolver } from '@hookform/resolvers/zod';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Controller, useForm } from 'react-hook-form';
import { FlatList, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { WebDbUnsupportedNotice } from '@/components/web-db-unsupported-notice';
import { db } from '@/db/client';
import { accounts } from '@/db/schema';
import { accountFormSchema } from '@/lib/validation/account-schema';

// z.coerce.number().default(0) makes the *input* type of `balance` `unknown`
// while the *output* (parsed) type is `number`. react-hook-form's `useForm`
// needs the raw (input) shape for field values and the parsed (output) shape
// for the submit handler, so we type it with zod's input/output helpers
// instead of the single `AccountFormValues` (output-only) type the brief
// suggested — using only the output type there causes a TS2322/TS2769
// mismatch against `zodResolver`'s inferred `Resolver` type.
type AccountFormInput = z.input<typeof accountFormSchema>;
type AccountFormOutput = z.output<typeof accountFormSchema>;

function AccountsScreenNative() {
  const { data } = useLiveQuery(db.select().from(accounts));
  const { control, handleSubmit, reset, formState } = useForm<
    AccountFormInput,
    unknown,
    AccountFormOutput
  >({
    resolver: zodResolver(accountFormSchema),
    defaultValues: { name: '', balance: 0, currency: 'VND' },
  });

  const onSubmit = handleSubmit(async (values) => {
    await db.insert(accounts).values(values);
    reset();
  });

  return (
    <SafeAreaView className="flex-1 gap-4 p-4">
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text className="text-muted-foreground">No accounts yet</Text>}
        renderItem={({ item }) => (
          <Card className="mb-2 p-3">
            <Text className="font-medium">{item.name}</Text>
            <Text className="text-muted-foreground">
              {item.balance} {item.currency}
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
      <Button onPress={onSubmit}>
        <Text>Add account</Text>
      </Button>
    </SafeAreaView>
  );
}

// Platform.OS never changes during the app's lifetime, so picking one fixed
// component here (rather than branching inside a single component's body,
// before its hooks run) keeps each exported component's hook calls
// unconditional. See src/db/client.ts for why web can't use the database.
export default Platform.OS === 'web' ? WebDbUnsupportedNotice : AccountsScreenNative;
