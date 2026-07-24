import { useQuery } from '@tanstack/react-query';

import {
  fetchNativePriceHistory,
  fetchTokenPriceHistory,
  type PricePoint,
} from '@shared/api/prices';
import { queryKeys } from '@shared/api/queryKeys';
import { useFiatCurrency } from '@shared/stores/fiatStore';
import { useWalletStore } from '@shared/stores/walletStore';

export type ChartRangeDays = 1 | 7 | 30;

/**
 * Historical price series for the native coin or an ERC-20 (chart).
 */
export function usePriceHistory(params: {
  days: ChartRangeDays;
  /** When set, loads ERC-20 chart; otherwise native. */
  tokenAddress?: string | null;
  enabled?: boolean;
}) {
  const network = useWalletStore(state => state.network);
  const fiat = useFiatCurrency();
  const assetId = params.tokenAddress?.toLowerCase() ?? 'native';

  return useQuery({
    queryKey: queryKeys.priceHistory(network, fiat, assetId, params.days),
    queryFn: async (): Promise<PricePoint[]> => {
      if (params.tokenAddress) {
        return fetchTokenPriceHistory({
          network,
          tokenAddress: params.tokenAddress,
          fiat,
          days: params.days,
        });
      }
      return fetchNativePriceHistory({
        network,
        fiat,
        days: params.days,
      });
    },
    enabled: params.enabled !== false,
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
  });
}
