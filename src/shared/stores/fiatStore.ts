import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  isFiatCurrency,
  type FiatCurrency,
} from '@shared/portfolio/fiat';

type FiatState = {
  currency: FiatCurrency;
  setCurrency: (currency: FiatCurrency) => void;
};

export const useFiatStore = create<FiatState>()(
  persist(
    set => ({
      currency: 'usd',
      setCurrency: currency => set({ currency }),
    }),
    {
      name: 'web3wallet-fiat',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({ currency: state.currency }),
      merge: (persisted, current) => {
        const raw = persisted as Partial<FiatState> | undefined;
        const currency =
          raw?.currency && isFiatCurrency(raw.currency)
            ? raw.currency
            : current.currency;
        return { ...current, ...raw, currency };
      },
    },
  ),
);

export function useFiatCurrency(): FiatCurrency {
  return useFiatStore(state => state.currency);
}
