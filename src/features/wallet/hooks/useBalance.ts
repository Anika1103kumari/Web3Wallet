import { useQuery } from '@tanstack/react-query';

import { getEthBalance } from '@shared/api/client';
import { queryKeys } from '@shared/api/queryKeys';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';

import { useEthPrice } from './useEthPrice';

const REFETCH_INTERVAL_MS = 30_000;

export type UseBalanceResult = {
  balanceEth: string;
  balanceUSD: string;
  isLoading: boolean;
  refetch: () => Promise<unknown>;
};

/** Loads ETH balance + USD value for the active wallet and network. */
export function useBalance(): UseBalanceResult {
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const { ethPriceUSD, isLoading: isEthPriceLoading } = useEthPrice();

  const {
    data: balanceEth,
    isLoading: isBalanceLoading,
    refetch: refetchBalance,
  } = useQuery({
    queryKey: address ? queryKeys.balance(address, network) : ['balance', null],
    queryFn: () => getEthBalance(address as string, network),
    enabled: address !== null,
    refetchInterval: REFETCH_INTERVAL_MS,
  });

  const resolvedBalanceEth = balanceEth ?? '0';
  const balanceUSD = (parseFloat(resolvedBalanceEth) * ethPriceUSD).toFixed(2);

  return {
    balanceEth: resolvedBalanceEth,
    balanceUSD,
    isLoading: address !== null && (isBalanceLoading || isEthPriceLoading),
    refetch: () => refetchBalance(),
  };
}
