import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useWalletStore } from '@shared/stores/walletStore';

export type AccountType = 'mnemonic' | 'privateKey';

export type WalletAccount = {
  id: string;
  address: string;
  type: AccountType;
  createdAt: number;
  label?: string;
};

type AccountsState = {
  accounts: WalletAccount[];
  activeAccountId: string | null;
};

type AccountsActions = {
  addAccount: (account: WalletAccount) => void;
  removeAccount: (accountId: string) => void;
  setActiveAccountId: (accountId: string) => void;
  clearAccounts: () => void;
};

type AccountsStore = AccountsState & AccountsActions;

const initialState: AccountsState = {
  accounts: [],
  activeAccountId: null,
};

export const useAccountsStore = create<AccountsStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      addAccount: account => {
        const state = get();
        const exists = state.accounts.some(a => a.id === account.id);
        if (exists) {
          return;
        }

        const nextActiveId = state.activeAccountId ?? account.id;
        set({
          accounts: [account, ...state.accounts],
          activeAccountId: nextActiveId,
        });

        if (!state.activeAccountId) {
          useWalletStore.getState().setAddress(account.address);
        }
      },

      removeAccount: accountId => {
        const state = get();
        const nextAccounts = state.accounts.filter(a => a.id !== accountId);
        const nextActive =
          state.activeAccountId === accountId
            ? nextAccounts[0]?.id ?? null
            : state.activeAccountId;

        set({ accounts: nextAccounts, activeAccountId: nextActive });

        const nextAccount = nextAccounts.find(a => a.id === nextActive) ?? null;
        if (nextAccount) {
          useWalletStore.getState().setAddress(nextAccount.address);
        } else {
          useWalletStore.getState().clearWallet();
        }
      },

      setActiveAccountId: accountId => {
        const account = get().accounts.find(a => a.id === accountId);
        if (!account) {
          return;
        }
        set({ activeAccountId: accountId });
        useWalletStore.getState().setAddress(account.address);
      },

      clearAccounts: () => set({ ...initialState }),
    }),
    {
      name: 'web3wallet-accounts',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        accounts: state.accounts,
        activeAccountId: state.activeAccountId,
      }),
    },
  ),
);

export function useActiveAccount(): WalletAccount | null {
  return useAccountsStore(state => {
    const activeId = state.activeAccountId;
    if (!activeId) return null;
    return state.accounts.find(a => a.id === activeId) ?? null;
  });
}

export function createAccountId(prefix: 'acc' | 'imp' = 'acc'): string {
  const rand = Math.random().toString(16).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

/** Switches active account and syncs the legacy wallet store address. */
export function switchActiveAccount(accountId: string): void {
  useAccountsStore.getState().setActiveAccountId(accountId);
}
