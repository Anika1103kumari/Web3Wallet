import { useMemo } from 'react';

import { getChainConfig } from '@shared/chains/config';
import {
  buildPortfolioSnapshot,
  type PortfolioSnapshot,
} from '@shared/portfolio/buildPortfolio';
import { formatFiat, formatPercentChange } from '@shared/portfolio/fiat';
import { useFiatCurrency } from '@shared/stores/fiatStore';
import { useWalletStore } from '@shared/stores/walletStore';

import { useAssetPrices } from './useAssetPrices';
import { useBalance } from './useBalance';
import { useTokenBalances } from './useTokenBalances';

export type UsePortfolioResult = {
  snapshot: PortfolioSnapshot;
  totalDisplay: string;
  changeDisplay: string;
  change24hPercent: number | null;
  isLoading: boolean;
  isFetching: boolean;
  isOfflineFallback: boolean;
  refetch: () => Promise<unknown>;
};

/** Aggregates native + token balances with live fiat prices into a portfolio. */
export function usePortfolio(): UsePortfolioResult {
  const network = useWalletStore(state => state.network);
  const fiat = useFiatCurrency();
  const chain = getChainConfig(network);

  const {
    balanceEth,
    isLoading: balanceLoading,
    refetch: refetchBalance,
  } = useBalance();

  const {
    tokens,
    isLoading: tokensLoading,
    refetch: refetchTokens,
  } = useTokenBalances();

  const tokenRefs = useMemo(
    () =>
      tokens.map(row => ({
        address: row.token.address,
        symbol: row.token.symbol,
      })),
    [tokens],
  );

  const {
    data: prices,
    isLoading: pricesLoading,
    isFetching: pricesFetching,
    isError: pricesError,
    dataUpdatedAt,
    refetch: refetchPrices,
  } = useAssetPrices(tokenRefs);

  const snapshot = useMemo(() => {
    const nativeBalance = Number.parseFloat(balanceEth) || 0;
    return buildPortfolioSnapshot({
      native: {
        symbol: chain.nativeSymbol,
        name: chain.label,
        balance: nativeBalance,
        price: prices?.native ?? null,
      },
      tokens: tokens.map(row => ({
        address: row.token.address,
        symbol: row.token.symbol,
        name: row.token.name,
        balance: Number.parseFloat(row.balance) || 0,
        price: prices?.tokens[row.token.address.toLowerCase()] ?? null,
      })),
    });
  }, [balanceEth, chain.label, chain.nativeSymbol, prices, tokens]);

  const refetch = async () =>
    Promise.all([refetchBalance(), refetchTokens(), refetchPrices()]);

  // Cached data with a price error → likely offline serving stale prices
  const isOfflineFallback = Boolean(pricesError && prices && dataUpdatedAt > 0);

  return {
    snapshot,
    totalDisplay: formatFiat(snapshot.totalValue, fiat),
    changeDisplay: formatPercentChange(snapshot.change24hPercent),
    change24hPercent: snapshot.change24hPercent,
    isLoading:
      balanceLoading || tokensLoading || (pricesLoading && !prices),
    isFetching: pricesFetching,
    isOfflineFallback,
    refetch,
  };
}
