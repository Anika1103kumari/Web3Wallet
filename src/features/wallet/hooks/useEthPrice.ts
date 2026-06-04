import { useQuery } from '@tanstack/react-query';

import { ENV } from '@config/env';

const ETH_PRICE_QUERY_KEY = ['ethPrice'] as const;

const REFETCH_INTERVAL_MS = 60_000;
const STALE_TIME_MS = 30_000;

type CoinGeckoEthPriceResponse = {
  ethereum: {
    usd: number;
  };
};

/**
 * Fetches the current ETH/USD spot price from CoinGecko for balance and fee USD display.
 */
async function fetchEthPriceUSD(): Promise<number> {
  const response = await fetch(ENV.COINGECKO_URL);

  if (!response.ok) {
    throw new Error(`Failed to fetch ETH price (${response.status})`);
  }

  const data = (await response.json()) as CoinGeckoEthPriceResponse;
  const price = data.ethereum?.usd;

  if (typeof price !== 'number' || Number.isNaN(price)) {
    throw new Error('Invalid ETH price response from CoinGecko');
  }

  return price;
}

export type UseEthPriceResult = {
  ethPriceUSD: number;
  isLoading: boolean;
  error: Error | null;
};

/**
 * Polls ETH/USD price every 60 seconds with a 30-second stale window.
 */
export function useEthPrice(): UseEthPriceResult {
  const { data, isLoading, error } = useQuery<number, Error>({
    queryKey: ETH_PRICE_QUERY_KEY,
    queryFn: fetchEthPriceUSD,
    staleTime: STALE_TIME_MS,
    refetchInterval: REFETCH_INTERVAL_MS,
  });

  return {
    ethPriceUSD: data ?? 0,
    isLoading,
    error: error ?? null,
  };
}
