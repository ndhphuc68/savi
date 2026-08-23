import { PortalHost } from '@rn-primitives/portal';
import { ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { LockScreen } from '@/components/lock-screen';
import { useDbMigrations } from '@/db/use-migrations';
import { NAV_THEME } from '@/lib/theme';
import { useLockStore } from '@/stores/lock-store';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { success, error } = useDbMigrations();
  const { isHydrated, isLockEnabled, isUnlocked, hydrate } = useLockStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (error) {
    throw error;
  }

  if (!success || !isHydrated) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? NAV_THEME.dark : NAV_THEME.light}>
      <AnimatedSplashOverlay />
      {isLockEnabled && !isUnlocked ? (
        <LockScreen />
      ) : (
        <>
          <AppTabs />
          <PortalHost />
        </>
      )}
    </ThemeProvider>
  );
}
