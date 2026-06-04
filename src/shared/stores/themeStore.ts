import { useMemo } from 'react';
import { useColorScheme, type ColorSchemeName } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemeMode } from '@shared/theme/tokens';

type ThemeState = {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
};

export const useThemeStore = create<ThemeState>()(
  persist(
    set => ({
      mode: 'system',
      setMode: mode => set({ mode }),
    }),
    {
      name: 'web3wallet-theme-mode',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

function resolveIsDark(mode: ThemeMode, systemScheme: ColorSchemeName): boolean {
  if (mode === 'dark') {
    return true;
  }
  if (mode === 'light') {
    return false;
  }
  return systemScheme === 'dark';
}

export function useThemeMode(): ThemeMode {
  return useThemeStore(state => state.mode);
}

export function useIsDark(): boolean {
  const mode = useThemeStore(state => state.mode);
  const systemScheme = useColorScheme();

  return useMemo(
    () => resolveIsDark(mode, systemScheme),
    [mode, systemScheme],
  );
}
