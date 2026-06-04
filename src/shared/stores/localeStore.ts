import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import i18n, { type SupportedLanguage } from '@shared/i18n';

type LocaleState = {
  language: SupportedLanguage;
  setLanguage: (language: SupportedLanguage) => void;
};

export const useLocaleStore = create<LocaleState>()(
  persist(
    set => ({
      language: 'en',
      setLanguage: language => {
        void i18n.changeLanguage(language);
        set({ language });
      },
    }),
    {
      name: 'web3wallet-locale',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => state => {
        if (state?.language) {
          void i18n.changeLanguage(state.language);
        }
      },
    },
  ),
);

export function useLanguage(): SupportedLanguage {
  return useLocaleStore(state => state.language);
}
