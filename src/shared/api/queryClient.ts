import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, onlineManager, focusManager } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { AppState, type AppStateStatus, Platform } from 'react-native';

const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24; // 24h offline cache

/** Wire React Query to RN AppState (refetch on foreground). */
export function bindQueryFocusManager(): () => void {
  const onChange = (status: AppStateStatus) => {
    if (Platform.OS !== 'web') {
      focusManager.setFocused(status === 'active');
    }
  };
  const sub = AppState.addEventListener('change', onChange);
  return () => sub.remove();
}

/** Wire React Query online status to NetInfo. */
export function bindQueryOnlineManager(): () => void {
  return NetInfo.addEventListener(state => {
    onlineManager.setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
  });
}

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 2,
        staleTime: 30_000,
        gcTime: CACHE_MAX_AGE_MS,
        /** Serve cached data while offline; refetch when back online. */
        networkMode: 'offlineFirst',
      },
      mutations: {
        networkMode: 'offlineFirst',
      },
    },
  });
}

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'web3wallet-react-query',
  throttleTime: 2_000,
});

export const persistOptions = {
  persister: queryPersister,
  maxAge: CACHE_MAX_AGE_MS,
  /** Persist price / balance queries for offline portfolio display. */
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) => {
      if (query.state.status !== 'success') {
        return false;
      }
      const root = query.queryKey[0];
      return (
        root === 'assetPrices' ||
        root === 'priceHistory' ||
        root === 'balance' ||
        root === 'tokenBalances' ||
        root === 'ethPrice' ||
        root === 'nfts' ||
        root === 'nftMetadata'
      );
    },
  },
} as const;
