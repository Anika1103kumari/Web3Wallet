import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { WalletNetwork } from '@shared/chains/types';

export type LocalTxStatus = 'pending' | 'success' | 'failed';

/** Locally persisted send history (native + ERC-20). */
export type LocalTransaction = {
  id: string;
  hash: string | null;
  network: WalletNetwork;
  accountAddress: string;
  direction: 'in' | 'out';
  /** Human-readable amount. */
  amount: string;
  symbol: string;
  /** Null for native transfers. */
  tokenAddress: string | null;
  counterparty: string;
  timestamp: number;
  status: LocalTxStatus;
  errorMessage?: string;
};

type LocalTxState = {
  transactions: LocalTransaction[];
};

type LocalTxActions = {
  addTransaction: (tx: LocalTransaction) => void;
  updateTransaction: (
    id: string,
    patch: Partial<Pick<LocalTransaction, 'hash' | 'status' | 'errorMessage'>>,
  ) => void;
  clearForAccount: (accountAddress: string) => void;
  clearAll: () => void;
};

type LocalTxStore = LocalTxState & LocalTxActions;

const MAX_STORED = 200;

export const useLocalTransactionsStore = create<LocalTxStore>()(
  persist(
    (set, get) => ({
      transactions: [],

      addTransaction: tx => {
        set({
          transactions: [tx, ...get().transactions].slice(0, MAX_STORED),
        });
      },

      updateTransaction: (id, patch) => {
        set({
          transactions: get().transactions.map(tx =>
            tx.id === id ? { ...tx, ...patch } : tx,
          ),
        });
      },

      clearForAccount: accountAddress => {
        const addr = accountAddress.toLowerCase();
        set({
          transactions: get().transactions.filter(
            tx => tx.accountAddress.toLowerCase() !== addr,
          ),
        });
      },

      clearAll: () => set({ transactions: [] }),
    }),
    {
      name: 'web3wallet-local-transactions',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({ transactions: state.transactions }),
    },
  ),
);

export function createLocalTxId(): string {
  return `ltx_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 8)}`;
}

/** Local outgoing txs for an account on a network (newest first). */
export function selectLocalTransactions(
  accountAddress: string,
  network: WalletNetwork,
): LocalTransaction[] {
  const addr = accountAddress.toLowerCase();
  return useLocalTransactionsStore
    .getState()
    .transactions.filter(
      tx =>
        tx.accountAddress.toLowerCase() === addr && tx.network === network,
    );
}
