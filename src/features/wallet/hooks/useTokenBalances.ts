import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

import { fetchTokenBalancesForAccount } from '@shared/api/tokens';
import { queryKeys } from '@shared/api/queryKeys';
import { useActiveAccount } from '@shared/stores/accountsStore';
import {
  getWatchedTokensForNetwork,
  useTokensStore,
} from '@shared/stores/tokensStore';
import { useWalletStore } from '@shared/stores/walletStore';
import type { TokenBalance } from '@shared/tokens/types';

const REFETCH_INTERVAL_MS = 30_000;

export type UseTokenBalancesResult = {
  tokens: TokenBalance[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
};

/** Loads ERC-20 balances for the active account on the selected network. */
export function useTokenBalances(): UseTokenBalancesResult {
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const customTokens = useTokensStore(state => state.customTokens);
  const hiddenKeys = useTokensStore(state => state.hiddenKeys);
  const cacheMetadataMany = useTokensStore(state => state.cacheMetadataMany);

  const watchSignature = `${network}:${Object.keys(customTokens)
    .sort()
    .join('|')}:${[...hiddenKeys].sort().join('|')}`;

  const query = useQuery({
    queryKey: address
      ? [...queryKeys.tokenBalances(address, network), watchSignature]
      : ['tokenBalances', null],
    queryFn: async () => {
      const watched = getWatchedTokensForNetwork(network);
      const rows = await fetchTokenBalancesForAccount({
        ownerAddress: address as string,
        network,
        watched: watched.map(t => ({
          metadata: {
            address: t.address,
            network: t.network,
            name: t.name,
            symbol: t.symbol,
            decimals: t.decimals,
            logoUri: t.logoUri,
          },
          source: t.source,
          hidden: t.hidden,
        })),
        metadataCache: useTokensStore.getState().metadataCache,
      });

      return rows.map(
        (row): TokenBalance => ({
          token: {
            ...row.metadata,
            source: row.source,
            hidden: false,
            addedAt: 0,
          },
          balance: row.balance,
          balanceRaw: row.balanceRaw,
        }),
      );
    },
    enabled: address !== null,
    refetchInterval: REFETCH_INTERVAL_MS,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (!query.data?.length) {
      return;
    }
    cacheMetadataMany(query.data.map(row => row.token));
  }, [query.data, cacheMetadataMany]);

  return {
    tokens: query.data ?? [],
    isLoading: address !== null && query.isLoading,
    isError: query.isError,
    error: query.error instanceof Error ? query.error : null,
    refetch: () => query.refetch(),
  };
}
