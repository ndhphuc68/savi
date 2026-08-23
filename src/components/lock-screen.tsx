import * as LocalAuthentication from 'expo-local-authentication';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ThemedView } from '@/components/themed-view';
import { useLockStore } from '@/stores/lock-store';

export function LockScreen() {
  const unlock = useLockStore((state) => state.unlock);
  const [error, setError] = useState<string | null>(null);

  const authenticate = useCallback(async () => {
    setError(null);
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      setError('No biometrics enrolled on this device.');
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Savi' });
    if (result.success) {
      unlock();
    } else {
      setError('Authentication failed.');
    }
  }, [unlock]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentionally auto-triggers the biometric prompt on mount
    authenticate();
  }, [authenticate]);

  return (
    <ThemedView className="flex-1 items-center justify-center gap-4">
      <Text className="text-lg font-medium">Savi is locked</Text>
      {error ? <Text className="text-destructive">{error}</Text> : null}
      <Button onPress={authenticate}>
        <Text>Unlock</Text>
      </Button>
    </ThemedView>
  );
}
