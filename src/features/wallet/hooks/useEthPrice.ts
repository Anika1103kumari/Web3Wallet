import { useQuery } from '@tanstack/react-query';

import { fetchNativeAssetPrice } from '@shared/api/prices';
import { queryKeys } from '@shared/api/queryKeys';
import { useWalletStore } from '@shared/stores/walletStore';

const REFETCH_INTERVAL_MS = 60_000;
const STALE_TIME_MS = 30_000;

export type UseEthPriceResult = {
  /** Native coin spot in USD (legacy name kept for call sites). */
  ethPriceUSD: number;
  isLoading: boolean;
  error: Error | null;
};

/**
 * Polls the active network's native coin USD price (ETH / POL / BNB).
 * Kept for Send / gas USD estimates; portfolio uses `useAssetPrices`.
 */
export function useEthPrice(): UseEthPriceResult {
  const network = useWalletStore(state => state.network);

  const { data, isLoading, error } = useQuery({
    queryKey: [...queryKeys.ethPrice(), network, 'usd'] as const,
    queryFn: async () => {
      const price = await fetchNativeAssetPrice(network, 'usd');
      return price.price;
    },
    staleTime: STALE_TIME_MS,
    refetchInterval: REFETCH_INTERVAL_MS,
  });

  return {
    ethPriceUSD: data ?? 0,
    isLoading,
    error: error ?? null,
  };
}
