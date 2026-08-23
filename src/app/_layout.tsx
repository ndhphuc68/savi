import { PortalHost } from '@rn-primitives/portal';
import { asc } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, Platform, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { LockScreen } from '@/components/lock-screen';
import { Text } from '@/components/ui/text';
import { ThemedView } from '@/components/themed-view';
import { db } from '@/db/client';
import { accounts } from '@/db/schema';
import { useDbMigrations } from '@/db/use-migrations';
import { NAV_THEME } from '@/lib/theme';
import { useLockStore } from '@/stores/lock-store';
import Onboarding from '@/components/onboarding';

SplashScreen.preventAutoHideAsync();

type NativeAccountGateProps = {
  isLockEnabled: boolean;
  isUnlocked: boolean;
};

function AppStack() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="transaction-form" options={{ headerShown: false }} />
    </Stack>
  );
}

function NativeAccountGate({ isLockEnabled, isUnlocked }: NativeAccountGateProps) {
  const { data, error, updatedAt } = useLiveQuery(
    db
      .select({ id: accounts.id })
      .from(accounts)
      .orderBy(asc(accounts.createdAt), asc(accounts.id))
      .limit(1)
  );

  if (error) {
    return (
      <ThemedView className="flex-1 items-center justify-center gap-2 p-4">
        <Text className="text-center text-lg font-medium">Something went wrong</Text>
        <Text className="text-center text-muted-foreground">
          Your local account could not be loaded. Please restart the app and try again.
        </Text>
      </ThemedView>
    );
  }

  if (!updatedAt) {
    return (
      <ThemedView className="flex-1 items-center justify-center gap-3 p-4">
        <ActivityIndicator />
        <Text className="text-muted-foreground">Loading your account…</Text>
      </ThemedView>
    );
  }

  if (data.length === 0) return <Onboarding />;

  return isLockEnabled && !isUnlocked ? <LockScreen /> : <AppStack />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { success, error } = useDbMigrations();
  const { isHydrated, isLockEnabled, isUnlocked, hydrate, lock } = useLockStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Re-lock whenever the app leaves the foreground. `isUnlocked` was
  // otherwise set once per process lifetime and never reset, so the app
  // stayed unlocked for the whole session even after backgrounding.
  // Zustand action references (like `lock`) are stable across renders, so
  // it's safe to depend on directly here without a ref.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        lock();
      }
    });
    return () => subscription.remove();
  }, [lock]);

  // Without an error boundary in the tree, `throw`ing on migration failure
  // would be a white screen (or a native crash) with the splash screen stuck
  // up forever (only `AnimatedSplashOverlay`, which never mounts on the error
  // branch below, hides it). Hide it ourselves whenever that branch renders.
  useEffect(() => {
    if (error) {
      SplashScreen.hideAsync();
    }
  }, [error]);

  if (error) {
    // Render a minimal recoverable fallback instead of throwing.
    return (
      <ThemedView className="flex-1 items-center justify-center gap-2 p-4">
        <Text className="text-center text-lg font-medium">Something went wrong</Text>
        <Text className="text-center text-muted-foreground">
          The local database failed to start: {error.message}
        </Text>
      </ThemedView>
    );
  }

  if (!success || !isHydrated) {
    return null;
  }

  // expo-sqlite's web backend is intentionally unsupported in this app. The
  // account gate must not query it; each database screen keeps rendering its
  // own web notice through the existing tab shell.
  if (Platform.OS === 'web') {
    return (
      <ThemeProvider value={colorScheme === 'dark' ? NAV_THEME.dark : NAV_THEME.light}>
        <AnimatedSplashOverlay />
        <AppStack />
        <PortalHost />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? NAV_THEME.dark : NAV_THEME.light}>
      <AnimatedSplashOverlay />
      <NativeAccountGate isLockEnabled={isLockEnabled} isUnlocked={isUnlocked} />
      <PortalHost />
    </ThemeProvider>
  );
}
