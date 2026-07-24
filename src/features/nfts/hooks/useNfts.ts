import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { fetchNftsForOwner } from '@shared/api/nfts';
import { queryKeys } from '@shared/api/queryKeys';
import {
  groupNftsByCollection,
  nftStorageKey,
  type NftCollectionGroup,
  type NftItem,
} from '@shared/nfts/types';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useNftsStore } from '@shared/stores/nftsStore';
import { useWalletStore } from '@shared/stores/walletStore';

const STALE_MS = 60_000;
const REFETCH_MS = 120_000;

export type UseNftsResult = {
  nfts: NftItem[];
  collections: NftCollectionGroup[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<unknown>;
};

/**
 * Network-aware NFT list: Alchemy ownership + custom imports, with metadata cache.
 */
export function useNfts(): UseNftsResult {
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const customNfts = useNftsStore(state => state.customNfts);
  const hiddenKeys = useNftsStore(state => state.hiddenKeys);
  const metadataCache = useNftsStore(state => state.metadataCache);
  const cacheNftsMany = useNftsStore(state => state.cacheNftsMany);

  const query = useQuery({
    queryKey: address
      ? queryKeys.nfts(address, network)
      : (['nfts', null] as const),
    queryFn: () =>
      fetchNftsForOwner({ owner: address as string, network }),
    enabled: address !== null,
    staleTime: STALE_MS,
    refetchInterval: REFETCH_MS,
  });

  useEffect(() => {
    if (query.data && query.data.length > 0) {
      cacheNftsMany(query.data);
    }
  }, [query.data, cacheNftsMany]);

  const nfts = useMemo(() => {
    const byKey = new Map<string, NftItem>();

    // Seed from cache for offline / while loading (current network only)
    for (const item of Object.values(metadataCache)) {
      if (item.network !== network) {
        continue;
      }
      byKey.set(
        nftStorageKey(item.network, item.contractAddress, item.tokenId),
        item,
      );
    }

    // Live discovered ownership overwrites cache
    for (const item of query.data ?? []) {
      byKey.set(
        nftStorageKey(item.network, item.contractAddress, item.tokenId),
        item,
      );
    }

    // Custom imports always visible on this network
    for (const item of Object.values(customNfts)) {
      if (item.network !== network) {
        continue;
      }
      const key = nftStorageKey(
        item.network,
        item.contractAddress,
        item.tokenId,
      );
      if (!byKey.has(key)) {
        byKey.set(key, item);
      }
    }

    return Array.from(byKey.values()).filter(item => {
      const key = nftStorageKey(
        item.network,
        item.contractAddress,
        item.tokenId,
      );
      return !hiddenKeys.includes(key);
    });
  }, [query.data, customNfts, hiddenKeys, metadataCache, network]);

  const collections = useMemo(() => groupNftsByCollection(nfts), [nfts]);

  return {
    nfts,
    collections,
    isLoading: address !== null && query.isLoading && nfts.length === 0,
    isFetching: query.isFetching,
    isError: query.isError && nfts.length === 0,
    error: query.error ?? null,
    refetch: () => query.refetch(),
  };
}
