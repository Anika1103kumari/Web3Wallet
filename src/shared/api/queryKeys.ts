import type { WalletNetwork } from '@shared/stores/walletStore';

/** React Query keys — keeps cache names in one place. */
export const queryKeys = {
  balance: (address: string, network: WalletNetwork) =>
    ['balance', network, address] as const,
  transactions: (address: string, network: WalletNetwork) =>
    ['transactions', network, address] as const,
  ethPrice: () => ['ethPrice'] as const,
};
