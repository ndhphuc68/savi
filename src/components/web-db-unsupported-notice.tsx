import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';

// expo-sqlite's web backend (WASM/OPFS) has a verified, reproducible defect in
// this project's dev environment: its main-thread/worker sync handshake times
// out ("Sync operation timeout") before the worker + wasm asset finish
// loading, regardless of when `openDatabaseSync` is called. Rather than crash
// the whole app, screens that need the local database render this notice on
// web instead. See the Task 9 report for the full diagnosis.
export function WebDbUnsupportedNotice() {
  return (
    <SafeAreaView className="flex-1 items-center justify-center gap-2 p-4">
      <Text className="text-center text-lg font-medium">Not available on web</Text>
      <Text className="text-center text-muted-foreground">
        This screen needs the local SQLite database, which isn&apos;t supported in a web browser
        yet. Please use iOS, Android, or an Expo development build.
      </Text>
    </SafeAreaView>
  );
}
