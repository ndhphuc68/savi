import * as LocalAuthentication from 'expo-local-authentication';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ThemedView } from '@/components/themed-view';
import { useLockStore } from '@/stores/lock-store';

export function LockScreen() {
  const unlock = useLockStore((state) => state.unlock);
  const setLockEnabled = useLockStore((state) => state.setLockEnabled);
  const [error, setError] = useState<string | null>(null);

  const authenticate = useCallback(async () => {
    setError(null);
    try {
      // Always attempt `authenticateAsync()` even if the hardware/enrollment
      // pre-check comes back false — bailing out early here would skip
      // iOS's device-passcode fallback (which `authenticateAsync` can still
      // offer even without biometrics enrolled) and leave the user with no
      // way forward except the escape hatch below.
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Savi' });
      if (result.success) {
        unlock();
      } else {
        setError(
          result.error === 'lockout' ? 'Too many attempts. Try again later.' : 'Authentication failed.'
        );
      }
    } catch {
      // `authenticateAsync` itself throws (rather than resolving
      // `{ success: false }`) when the method isn't available at all —
      // e.g. expo-local-authentication's web shim doesn't implement it.
      // Surface that as a message instead of crashing; the escape hatch
      // below is still the way forward.
      setError('Biometric authentication is not available. Use the button below to disable app lock.');
    }
  }, [unlock]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentionally auto-triggers the biometric prompt on mount
    authenticate();
  }, [authenticate]);

  const disableLock = useCallback(() => {
    setLockEnabled(false).then(unlock);
  }, [setLockEnabled, unlock]);

  return (
    <ThemedView className="flex-1 items-center justify-center gap-4">
      <Text className="text-lg font-medium">Savi is locked</Text>
      {error ? <Text className="text-destructive">{error}</Text> : null}
      <Button onPress={authenticate}>
        <Text>Unlock</Text>
      </Button>
      {/* Escape hatch: authentication can fail for reasons entirely outside
          the user's control (no biometrics enrolled, hardware unavailable,
          lockout), so there must always be a way to turn the lock back off
          from here instead of being permanently stuck on this screen. */}
      <Button variant="ghost" onPress={disableLock}>
        <Text className="text-muted-foreground">Disable app lock</Text>
      </Button>
    </ThemedView>
  );
}
