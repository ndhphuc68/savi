import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const LOCK_ENABLED_KEY = 'savi.appLockEnabled';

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
    const stored = await SecureStore.getItemAsync(LOCK_ENABLED_KEY);
    set({ isLockEnabled: stored === 'true', isHydrated: true });
  },
  setLockEnabled: async (enabled: boolean) => {
    await SecureStore.setItemAsync(LOCK_ENABLED_KEY, String(enabled));
    set({ isLockEnabled: enabled });
  },
  unlock: () => set({ isUnlocked: true }),
  lock: () => set({ isUnlocked: false }),
}));
