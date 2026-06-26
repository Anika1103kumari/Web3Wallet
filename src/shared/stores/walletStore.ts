import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { SUPPORTED_NETWORKS, type WalletNetwork } from '@shared/chains/types';

export type { WalletNetwork } from '@shared/chains/types';

export interface WalletState {
  address: string | null;
  isWalletCreated: boolean;
  /** When true, user must unlock with biometrics before using the app. */
  isLocked: boolean;
  network: WalletNetwork;
}

export interface WalletActions {
  setAddress: (address: string) => void;
  setIsWalletCreated: (value: boolean) => void;
  lock: () => void;
  unlock: () => void;
  switchNetwork: (network: WalletNetwork) => void;
  clearWallet: () => void;
}

type WalletStore = WalletState & WalletActions;

const initialState: WalletState = {
  address: null,
  isWalletCreated: false,
  isLocked: false,
  network: 'sepolia',
};

export const useWalletStore = create<WalletStore>()(
  persist(
    set => ({
      ...initialState,

      setAddress: address => set({ address }),

      setIsWalletCreated: value => set({ isWalletCreated: value }),

      lock: () => set({ isLocked: true }),

      unlock: () => set({ isLocked: false }),

      switchNetwork: network => set({ network }),

      clearWallet: () => set({ ...initialState }),
    }),
    {
      name: 'web3wallet-wallet',
      storage: createJSONStorage(() => AsyncStorage),
      // Never store private keys here — only safe metadata.
      partialize: state => ({
        address: state.address,
        isWalletCreated: state.isWalletCreated,
        network: state.network,
      }),
      // After app restart, require unlock again if a wallet exists.
      onRehydrateStorage: () => state => {
        const patch: Partial<WalletState> = {};
        if (state?.isWalletCreated) {
          patch.isLocked = true;
        }
        if (state?.network && !SUPPORTED_NETWORKS.includes(state.network)) {
          patch.network = 'sepolia';
        }
        if (Object.keys(patch).length > 0) {
          useWalletStore.setState(patch);
        }
      },
    },
  ),
);

/** True after saved wallet settings are loaded from AsyncStorage. */
export function useWalletHydrated(): boolean {
  return useWalletStore.persist.hasHydrated();
}
