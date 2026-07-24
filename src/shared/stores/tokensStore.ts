import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { WalletNetwork } from '@shared/chains/types';
import { getDefaultTokens } from '@shared/tokens/defaultTokens';
import {
  tokenStorageKey,
  type TokenMetadata,
  type WatchedToken,
} from '@shared/tokens/types';

type TokensState = {
  /** Custom imported tokens keyed by `network:address`. */
  customTokens: Record<string, WatchedToken>;
  /** Hidden token keys (`network:address`) — defaults + customs + discovered. */
  hiddenKeys: string[];
  /** Persisted metadata cache for faster reloads / offline display. */
  metadataCache: Record<string, TokenMetadata>;
};

type TokensActions = {
  importToken: (metadata: TokenMetadata) => { ok: true } | { ok: false; error: string };
  hideToken: (network: WalletNetwork, address: string) => void;
  unhideToken: (network: WalletNetwork, address: string) => void;
  removeCustomToken: (network: WalletNetwork, address: string) => void;
  cacheMetadata: (metadata: TokenMetadata) => void;
  cacheMetadataMany: (items: TokenMetadata[]) => void;
  clearTokens: () => void;
};

type TokensStore = TokensState & TokensActions;

const initialState: TokensState = {
  customTokens: {},
  hiddenKeys: [],
  metadataCache: {},
};

export const useTokensStore = create<TokensStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      importToken: metadata => {
        const key = tokenStorageKey(metadata.network, metadata.address);
        const existing = get().customTokens[key];
        if (existing && !existing.hidden) {
          return { ok: false, error: 'Token already imported' };
        }

        const token: WatchedToken = {
          ...metadata,
          address: metadata.address,
          source: 'custom',
          hidden: false,
          addedAt: Date.now(),
        };

        set(state => ({
          customTokens: { ...state.customTokens, [key]: token },
          hiddenKeys: state.hiddenKeys.filter(k => k !== key),
          metadataCache: { ...state.metadataCache, [key]: metadata },
        }));

        return { ok: true };
      },

      hideToken: (network, address) => {
        const key = tokenStorageKey(network, address);
        set(state => {
          const custom = state.customTokens[key];
          return {
            hiddenKeys: state.hiddenKeys.includes(key)
              ? state.hiddenKeys
              : [...state.hiddenKeys, key],
            customTokens: custom
              ? {
                  ...state.customTokens,
                  [key]: { ...custom, hidden: true },
                }
              : state.customTokens,
          };
        });
      },

      unhideToken: (network, address) => {
        const key = tokenStorageKey(network, address);
        set(state => {
          const custom = state.customTokens[key];
          return {
            hiddenKeys: state.hiddenKeys.filter(k => k !== key),
            customTokens: custom
              ? {
                  ...state.customTokens,
                  [key]: { ...custom, hidden: false },
                }
              : state.customTokens,
          };
        });
      },

      removeCustomToken: (network, address) => {
        const key = tokenStorageKey(network, address);
        set(state => {
          const nextCustom = { ...state.customTokens };
          delete nextCustom[key];
          return {
            customTokens: nextCustom,
            hiddenKeys: state.hiddenKeys.filter(k => k !== key),
          };
        });
      },

      cacheMetadata: metadata => {
        const key = tokenStorageKey(metadata.network, metadata.address);
        set(state => ({
          metadataCache: { ...state.metadataCache, [key]: metadata },
        }));
      },

      cacheMetadataMany: items => {
        if (items.length === 0) {
          return;
        }
        set(state => {
          const next = { ...state.metadataCache };
          for (const item of items) {
            next[tokenStorageKey(item.network, item.address)] = item;
          }
          return { metadataCache: next };
        });
      },

      clearTokens: () => set({ ...initialState }),
    }),
    {
      name: 'web3wallet-tokens',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        customTokens: state.customTokens,
        hiddenKeys: state.hiddenKeys,
        metadataCache: state.metadataCache,
      }),
    },
  ),
);

/**
 * Builds the watchlist for a network: defaults + customs, with hide flags applied.
 * Discovered tokens are not persisted here — they come from the balance query.
 */
export function getWatchedTokensForNetwork(network: WalletNetwork): WatchedToken[] {
  const { customTokens, hiddenKeys, metadataCache } = useTokensStore.getState();
  const hidden = new Set(hiddenKeys);
  const result: WatchedToken[] = [];
  const seen = new Set<string>();

  for (const meta of getDefaultTokens(network)) {
    const key = tokenStorageKey(network, meta.address);
    seen.add(key);
    const cached = metadataCache[key];
    result.push({
      ...(cached ?? meta),
      address: meta.address,
      network,
      source: 'default',
      hidden: hidden.has(key),
      addedAt: 0,
    });
  }

  for (const [key, token] of Object.entries(customTokens)) {
    if (token.network !== network) {
      continue;
    }
    if (seen.has(key)) {
      // Prefer custom entry when user imported a default token explicitly.
      const idx = result.findIndex(
        t => t.address.toLowerCase() === token.address.toLowerCase(),
      );
      if (idx >= 0) {
        result[idx] = {
          ...token,
          hidden: hidden.has(key) || token.hidden,
          source: 'custom',
        };
      }
      continue;
    }
    seen.add(key);
    result.push({
      ...token,
      hidden: hidden.has(key) || token.hidden,
    });
  }

  return result;
}

export function useTokensHydrated(): boolean {
  return useTokensStore.persist.hasHydrated();
}
