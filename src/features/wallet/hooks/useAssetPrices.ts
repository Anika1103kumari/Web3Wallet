import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  fetchNativeAssetPrice,
  fetchTokenAssetPrices,
  type AssetPrice,
} from '@shared/api/prices';
import { queryKeys } from '@shared/api/queryKeys';
import { useFiatCurrency } from '@shared/stores/fiatStore';
import { useWalletStore } from '@shared/stores/walletStore';

const REFETCH_MS = 60_000;
const STALE_MS = 30_000;

export type AssetPricesMap = {
  native: AssetPrice | null;
  tokens: Record<string, AssetPrice>;
};

/**
 * Live native + ERC-20 prices (selected fiat) with 24h change.
 * `tokenRefs` should be stable-ish; pass addresses currently shown.
 */
export function useAssetPrices(
  tokenRefs: Array<{ address: string; symbol: string }>,
) {
  const network = useWalletStore(state => state.network);
  const fiat = useFiatCurrency();

  const tokenKey = useMemo(() => {
    if (tokenRefs.length === 0) {
      return 'none';
    }
    return tokenRefs
      .map(t => `${t.address.toLowerCase()}:${t.symbol.toUpperCase()}`)
      .sort()
      .join('|');
  }, [tokenRefs]);

  const tokensStable = useMemo(
    () =>
      tokenRefs.map(t => ({
        address: t.address,
        symbol: t.symbol,
      })),
    // tokenKey captures content; avoid referential churn from parents
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tokenKey],
  );

  return useQuery({
    queryKey: queryKeys.assetPrices(network, fiat, tokenKey),
    queryFn: async (): Promise<AssetPricesMap> => {
      const [native, tokens] = await Promise.all([
        fetchNativeAssetPrice(network, fiat),
        fetchTokenAssetPrices({
          network,
          fiat,
          tokens: tokensStable,
        }),
      ]);
      return { native, tokens };
    },
    staleTime: STALE_MS,
    refetchInterval: REFETCH_MS,
  });
}
