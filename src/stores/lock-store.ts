import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

const LOCK_ENABLED_KEY = 'savi.appLockEnabled';

// expo-secure-store has no web implementation for getItemAsync/setItemAsync
// (it throws "ExpoSecureStore.default.getValueWithKeyAsync is not a
// function"), so on web we fall back to localStorage. Native (iOS/Android)
// behavior below is unchanged.
async function getStoredLockEnabled(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(LOCK_ENABLED_KEY) : null;
  }
  return SecureStore.getItemAsync(LOCK_ENABLED_KEY);
}

async function setStoredLockEnabled(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LOCK_ENABLED_KEY, value);
    }
    return;
  }
  await SecureStore.setItemAsync(LOCK_ENABLED_KEY, value);
}

type LockState = {
  isHydrated: boolean;
  isLockEnabled: boolean;
  isUnlocked: boolean;
  hydrate: () => Promise<void>;
  setLockEnabled: (enabled: boolean) => Promise<void>;
  unlock: () => void;
  lock: () => void;
};

export const useLockStore = create<LockState>((set) => ({
  isHydrated: false,
  isLockEnabled: false,
  isUnlocked: false,
  hydrate: async () => {
    try {
      const stored = await getStoredLockEnabled();
      set({ isLockEnabled: stored === 'true', isHydrated: true });
    } catch {
      // If SecureStore/localStorage itself fails, default to unlocked
      // (isLockEnabled: false) rather than leaving `_layout.tsx`'s
      // `!isHydrated` guard stuck on a blank screen forever.
      set({ isLockEnabled: false, isHydrated: true });
    }
  },
  setLockEnabled: async (enabled: boolean) => {
    await setStoredLockEnabled(String(enabled));
    set({ isLockEnabled: enabled });
  },
  unlock: () => set({ isUnlocked: true }),
  lock: () => set({ isUnlocked: false }),
}));
