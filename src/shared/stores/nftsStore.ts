import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { WalletNetwork } from '@shared/chains/types';
import { nftStorageKey, type NftItem } from '@shared/nfts/types';

type NftsState = {
  /** Manually imported NFTs keyed by network:contract:tokenId. */
  customNfts: Record<string, NftItem>;
  /** Hidden NFT keys. */
  hiddenKeys: string[];
  /** Persisted metadata cache (discovered + custom) for offline gallery. */
  metadataCache: Record<string, NftItem>;
};

type NftsActions = {
  importNft: (nft: NftItem) => { ok: true } | { ok: false; error: string };
  hideNft: (
    network: WalletNetwork,
    contractAddress: string,
    tokenId: string,
  ) => void;
  unhideNft: (
    network: WalletNetwork,
    contractAddress: string,
    tokenId: string,
  ) => void;
  removeCustomNft: (
    network: WalletNetwork,
    contractAddress: string,
    tokenId: string,
  ) => void;
  cacheNft: (nft: NftItem) => void;
  cacheNftsMany: (items: NftItem[]) => void;
  clearNfts: () => void;
};

type NftsStore = NftsState & NftsActions;

const initialState: NftsState = {
  customNfts: {},
  hiddenKeys: [],
  metadataCache: {},
};

export const useNftsStore = create<NftsStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      importNft: nft => {
        const key = nftStorageKey(nft.network, nft.contractAddress, nft.tokenId);
        const existing = get().customNfts[key];
        if (existing) {
          return { ok: false, error: 'NFT already imported' };
        }

        const item: NftItem = {
          ...nft,
          source: 'custom',
          updatedAt: Date.now(),
        };

        set(state => ({
          customNfts: { ...state.customNfts, [key]: item },
          hiddenKeys: state.hiddenKeys.filter(k => k !== key),
          metadataCache: { ...state.metadataCache, [key]: item },
        }));

        return { ok: true };
      },

      hideNft: (network, contractAddress, tokenId) => {
        const key = nftStorageKey(network, contractAddress, tokenId);
        set(state => ({
          hiddenKeys: state.hiddenKeys.includes(key)
            ? state.hiddenKeys
            : [...state.hiddenKeys, key],
        }));
      },

      unhideNft: (network, contractAddress, tokenId) => {
        const key = nftStorageKey(network, contractAddress, tokenId);
        set(state => ({
          hiddenKeys: state.hiddenKeys.filter(k => k !== key),
        }));
      },

      removeCustomNft: (network, contractAddress, tokenId) => {
        const key = nftStorageKey(network, contractAddress, tokenId);
        set(state => {
          const { [key]: _removed, ...rest } = state.customNfts;
          const { [key]: _meta, ...metaRest } = state.metadataCache;
          return {
            customNfts: rest,
            metadataCache: metaRest,
            hiddenKeys: state.hiddenKeys.filter(k => k !== key),
          };
        });
      },

      cacheNft: nft => {
        const key = nftStorageKey(nft.network, nft.contractAddress, nft.tokenId);
        set(state => ({
          metadataCache: { ...state.metadataCache, [key]: nft },
        }));
      },

      cacheNftsMany: items => {
        if (items.length === 0) {
          return;
        }
        set(state => {
          const next = { ...state.metadataCache };
          for (const nft of items) {
            const key = nftStorageKey(
              nft.network,
              nft.contractAddress,
              nft.tokenId,
            );
            next[key] = nft;
          }
          return { metadataCache: next };
        });
      },

      clearNfts: () => set({ ...initialState }),
    }),
    {
      name: 'web3wallet-nfts',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        customNfts: state.customNfts,
        hiddenKeys: state.hiddenKeys,
        metadataCache: state.metadataCache,
      }),
    },
  ),
);
