import type { WalletNetwork } from '@shared/chains/types';

export type NftTokenType = 'ERC721' | 'ERC1155' | 'UNKNOWN';

/** Normalized NFT item for UI + cache. */
export type NftItem = {
  network: WalletNetwork;
  contractAddress: string;
  tokenId: string;
  tokenType: NftTokenType;
  /** ERC-1155 balance; ERC-721 is always "1". */
  balance: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  collectionName: string;
  collectionSymbol: string | null;
  /** How this NFT entered the wallet view. */
  source: 'discovered' | 'custom';
  /** Floor / traits omitted — metadata-focused MVP. */
  rawMetadata?: Record<string, unknown> | null;
  updatedAt: number;
};

export type NftCollectionGroup = {
  contractAddress: string;
  name: string;
  symbol: string | null;
  tokenType: NftTokenType;
  items: NftItem[];
};

export function nftStorageKey(
  network: WalletNetwork,
  contractAddress: string,
  tokenId: string,
): string {
  return `${network}:${contractAddress.toLowerCase()}:${tokenId}`;
}

export function collectionKey(
  network: WalletNetwork,
  contractAddress: string,
): string {
  return `${network}:${contractAddress.toLowerCase()}`;
}

/** Groups NFTs by contract for gallery sections. */
export function groupNftsByCollection(items: NftItem[]): NftCollectionGroup[] {
  const map = new Map<string, NftCollectionGroup>();

  for (const item of items) {
    const key = item.contractAddress.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.items.push(item);
      continue;
    }
    map.set(key, {
      contractAddress: item.contractAddress,
      name: item.collectionName || 'Collection',
      symbol: item.collectionSymbol,
      tokenType: item.tokenType,
      items: [item],
    });
  }

  return Array.from(map.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}
