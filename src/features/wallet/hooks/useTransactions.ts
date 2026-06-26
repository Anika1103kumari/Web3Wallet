import { useQuery } from '@tanstack/react-query';

import { fetchRecentTransactions } from '@shared/api/transactionHistory';
import { queryKeys } from '@shared/api/queryKeys';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';

const REFETCH_INTERVAL_MS = 60_000;

/** Loads recent send/receive history from Alchemy for the home screen. */
export function useTransactions() {
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);

  return useQuery({
    queryKey: address ? queryKeys.transactions(address, network) : ['transactions', null],
    queryFn: () => fetchRecentTransactions(address as string, network),
    enabled: address !== null,
    refetchInterval: REFETCH_INTERVAL_MS,
  });
}
