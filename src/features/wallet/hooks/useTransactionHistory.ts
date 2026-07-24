import { useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';

import {
  fetchTransactionHistoryPage,
  type HistoryPageKey,
  type WalletTransaction,
} from '@shared/api/transactionHistory';
import { queryKeys } from '@shared/api/queryKeys';
import { getChainConfig } from '@shared/chains/config';
import type { WalletNetwork } from '@shared/chains/types';
import { useActiveAccount } from '@shared/stores/accountsStore';
import {
  useLocalTransactionsStore,
  type LocalTransaction,
} from '@shared/stores/localTransactionsStore';
import { useWalletStore } from '@shared/stores/walletStore';

const STALE_TIME_MS = 30_000;
const GC_TIME_MS = 1000 * 60 * 30;

function mergeTransactions(
  remote: WalletTransaction[],
  local: WalletTransaction[],
): WalletTransaction[] {
  const seen = new Set<string>();
  const merged: WalletTransaction[] = [];

  for (const tx of [...local, ...remote]) {
    const key = tx.hash
      ? `h:${tx.hash.toLowerCase()}:${(tx.tokenAddress ?? 'native').toLowerCase()}:${tx.direction}`
      : tx.id;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    merged.push(tx);
  }

  merged.sort((a, b) => b.timestamp - a.timestamp);
  return merged;
}

function mapLocalTx(
  tx: LocalTransaction,
  nativeSymbol: string,
): WalletTransaction {
  return {
    id: tx.id,
    hash: tx.hash ?? '',
    direction: tx.direction,
    amountEth: tx.amount,
    counterparty: tx.counterparty,
    timestamp: tx.timestamp,
    symbol: tx.symbol || nativeSymbol,
    tokenAddress: tx.tokenAddress,
    assetType: tx.tokenAddress ? 'erc20' : 'native',
    status: tx.status,
    errorMessage: tx.errorMessage,
  };
}

function filterLocal(
  localAll: LocalTransaction[],
  address: string,
  network: WalletNetwork,
  nativeSymbol: string,
): WalletTransaction[] {
  const addr = address.toLowerCase();
  return localAll
    .filter(
      tx =>
        tx.accountAddress.toLowerCase() === addr && tx.network === network,
    )
    .map(tx => mapLocalTx(tx, nativeSymbol));
}

type UseTransactionHistoryOptions = {
  /** When set, returns only the first N merged rows (home preview). */
  previewLimit?: number;
};

/**
 * Cached infinite history: native + ERC-20, merged with local pending/failed sends.
 */
export function useTransactionHistory(options?: UseTransactionHistoryOptions) {
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const localAll = useLocalTransactionsStore(state => state.transactions);
  const nativeSymbol = getChainConfig(network).nativeSymbol;
  const previewLimit = options?.previewLimit;

  const query = useInfiniteQuery({
    queryKey: address
      ? queryKeys.transactionHistory(address, network)
      : ['transactionHistory', 'empty'],
    queryFn: ({ pageParam }) =>
      fetchTransactionHistoryPage({
        address: address as string,
        network,
        pageKey: pageParam as HistoryPageKey | null,
      }),
    initialPageParam: null as HistoryPageKey | null,
    getNextPageParam: lastPage => lastPage.nextPageKey ?? undefined,
    enabled: address !== null,
    staleTime: STALE_TIME_MS,
    gcTime: GC_TIME_MS,
  });

  const localMapped = useMemo(() => {
    if (!address) {
      return [];
    }
    return filterLocal(localAll, address, network, nativeSymbol);
  }, [address, network, nativeSymbol, localAll]);

  const remote = useMemo(
    () => query.data?.pages.flatMap(page => page.transactions) ?? [],
    [query.data],
  );

  const transactions = useMemo(() => {
    const merged = mergeTransactions(remote, localMapped);
    if (previewLimit != null) {
      return merged.slice(0, previewLimit);
    }
    return merged;
  }, [remote, localMapped, previewLimit]);

  return {
    ...query,
    transactions,
    isRefreshing: query.isRefetching && !query.isFetchingNextPage,
  };
}

/** Compact home list — same React Query cache as full history. */
export function useTransactions() {
  const history = useTransactionHistory({ previewLimit: 8 });
  return {
    ...history,
    data: history.transactions,
  };
}
