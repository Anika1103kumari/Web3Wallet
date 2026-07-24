import { getAddress, type Address } from 'viem';

import { getPublicClient } from '@shared/api/client';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';
import type { NftItem, NftTokenType } from '@shared/nfts/types';

const ERC721_ABI = [
  {
    type: 'function',
    name: 'ownerOf',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ type: 'address' }],
  },
  {
    type: 'function',
    name: 'tokenURI',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ type: 'string' }],
  },
  {
    type: 'function',
    name: 'name',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'string' }],
  },
  {
    type: 'function',
    name: 'symbol',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'string' }],
  },
] as const;

const ERC1155_ABI = [
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [
      { name: 'account', type: 'address' },
      { name: 'id', type: 'uint256' },
    ],
    outputs: [{ type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'uri',
    stateMutability: 'view',
    inputs: [{ name: 'id', type: 'uint256' }],
    outputs: [{ type: 'string' }],
  },
] as const;

type AlchemyOwnedNft = {
  contract?: {
    address?: string;
    name?: string;
    symbol?: string;
    tokenType?: string;
  };
  tokenId?: string;
  tokenType?: string;
  name?: string;
  description?: string;
  balance?: string;
  image?: {
    cachedUrl?: string | null;
    thumbnailUrl?: string | null;
    originalUrl?: string | null;
    pngUrl?: string | null;
  };
  raw?: {
    metadata?: Record<string, unknown> | null;
  };
};

type AlchemyOwnerResponse = {
  ownedNfts?: AlchemyOwnedNft[];
  pageKey?: string;
  totalCount?: number;
};

type AlchemyMetadataResponse = AlchemyOwnedNft & {
  contract?: AlchemyOwnedNft['contract'];
};

/**
 * Derive Alchemy NFT v3 base URL from the network RPC URL
 * (`…/v2/{key}` → `…/nft/v3/{key}`).
 */
export function getAlchemyNftBaseUrl(network: WalletNetwork): string | null {
  const rpc = getRpcUrl(network);
  if (!rpc.includes('alchemy.com')) {
    return null;
  }
  const match = rpc.match(/^(https:\/\/[^/]+)\/v2\/([^/?#]+)/i);
  if (!match) {
    return null;
  }
  return `${match[1]}/nft/v3/${match[2]}`;
}

function normalizeTokenType(raw?: string): NftTokenType {
  const upper = (raw ?? '').toUpperCase();
  if (upper.includes('1155')) {
    return 'ERC1155';
  }
  if (upper.includes('721')) {
    return 'ERC721';
  }
  return 'UNKNOWN';
}

function pickImage(nft: AlchemyOwnedNft): string | null {
  return (
    nft.image?.cachedUrl ||
    nft.image?.pngUrl ||
    nft.image?.thumbnailUrl ||
    nft.image?.originalUrl ||
    null
  );
}

function mapAlchemyNft(
  network: WalletNetwork,
  nft: AlchemyOwnedNft,
  source: NftItem['source'],
): NftItem | null {
  const contractAddress = nft.contract?.address;
  const tokenId = nft.tokenId;
  if (!contractAddress || tokenId == null || tokenId === '') {
    return null;
  }

  const tokenType = normalizeTokenType(
    nft.tokenType ?? nft.contract?.tokenType,
  );

  return {
    network,
    contractAddress: getAddress(contractAddress as Address),
    tokenId: String(tokenId),
    tokenType,
    balance: nft.balance ?? (tokenType === 'ERC1155' ? '0' : '1'),
    name: nft.name?.trim() || `#${tokenId}`,
    description: nft.description?.trim() || null,
    imageUrl: pickImage(nft),
    collectionName:
      nft.contract?.name?.trim() ||
      truncateAddress(contractAddress),
    collectionSymbol: nft.contract?.symbol?.trim() || null,
    source,
    rawMetadata: nft.raw?.metadata ?? null,
    updatedAt: Date.now(),
  };
}

function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/**
 * Fetches owned ERC-721 / ERC-1155 NFTs for an address (Alchemy NFT API).
 * Paginates until exhausted (capped for safety).
 */
export async function fetchNftsForOwner(params: {
  owner: string;
  network: WalletNetwork;
}): Promise<NftItem[]> {
  const base = getAlchemyNftBaseUrl(params.network);
  if (!base) {
    throw new Error('NFT API requires an Alchemy RPC URL for this network');
  }

  const items: NftItem[] = [];
  let pageKey: string | undefined;
  let pages = 0;
  const maxPages = 8;

  do {
    const url = new URL(`${base}/getNFTsForOwner`);
    url.searchParams.set('owner', params.owner);
    url.searchParams.set('withMetadata', 'true');
    url.searchParams.set('pageSize', '100');
    // Exclude spam when Alchemy supports it
    url.searchParams.set('excludeFilters[]', 'SPAM');
    if (pageKey) {
      url.searchParams.set('pageKey', pageKey);
    }

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`NFT fetch failed (${response.status})`);
    }

    const data = (await response.json()) as AlchemyOwnerResponse;
    for (const raw of data.ownedNfts ?? []) {
      const mapped = mapAlchemyNft(params.network, raw, 'discovered');
      if (mapped) {
        items.push(mapped);
      }
    }

    pageKey = data.pageKey;
    pages += 1;
  } while (pageKey && pages < maxPages);

  return items;
}

/**
 * Fetches a single NFT's metadata (import / details refresh).
 */
export async function fetchNftMetadata(params: {
  network: WalletNetwork;
  contractAddress: string;
  tokenId: string;
  tokenType?: NftTokenType;
}): Promise<NftItem> {
  const base = getAlchemyNftBaseUrl(params.network);
  if (base) {
    const url = new URL(`${base}/getNFTMetadata`);
    url.searchParams.set('contractAddress', params.contractAddress);
    url.searchParams.set('tokenId', params.tokenId);
    url.searchParams.set('refreshCache', 'false');
    if (params.tokenType && params.tokenType !== 'UNKNOWN') {
      url.searchParams.set('tokenType', params.tokenType);
    }

    const response = await fetch(url.toString());
    if (response.ok) {
      const data = (await response.json()) as AlchemyMetadataResponse;
      const mapped = mapAlchemyNft(params.network, data, 'custom');
      if (mapped) {
        return mapped;
      }
    }
  }

  // Fallback: on-chain read when Alchemy NFT API is unavailable / misses the token
  return fetchNftMetadataOnChain(params);
}

/**
 * Validates that `owner` holds the NFT, then returns metadata for import.
 */
export async function validateOwnedNft(params: {
  network: WalletNetwork;
  owner: string;
  contractAddress: string;
  tokenId: string;
}): Promise<NftItem> {
  const client = getPublicClient(params.network);
  const contract = getAddress(params.contractAddress as Address);
  const owner = getAddress(params.owner as Address);
  const tokenId = BigInt(params.tokenId);

  let tokenType: NftTokenType = 'UNKNOWN';
  let balance = '1';

  try {
    const onChainOwner = await client.readContract({
      address: contract,
      abi: ERC721_ABI,
      functionName: 'ownerOf',
      args: [tokenId],
    });
    if (getAddress(onChainOwner) !== owner) {
      throw new Error('You do not own this NFT');
    }
    tokenType = 'ERC721';
  } catch (err) {
    // Try ERC-1155 balance
    try {
      const bal = await client.readContract({
        address: contract,
        abi: ERC1155_ABI,
        functionName: 'balanceOf',
        args: [owner, tokenId],
      });
      if (bal === 0n) {
        throw new Error('You do not own this NFT');
      }
      tokenType = 'ERC1155';
      balance = bal.toString();
    } catch (inner) {
      if (err instanceof Error && err.message === 'You do not own this NFT') {
        throw err;
      }
      if (inner instanceof Error && inner.message === 'You do not own this NFT') {
        throw inner;
      }
      throw new Error('Could not verify NFT ownership on this network');
    }
  }

  const metadata = await fetchNftMetadata({
    network: params.network,
    contractAddress: contract,
    tokenId: params.tokenId,
    tokenType,
  });

  return {
    ...metadata,
    tokenType: metadata.tokenType === 'UNKNOWN' ? tokenType : metadata.tokenType,
    balance: tokenType === 'ERC1155' ? balance : metadata.balance || '1',
    source: 'custom',
  };
}

async function fetchNftMetadataOnChain(params: {
  network: WalletNetwork;
  contractAddress: string;
  tokenId: string;
  tokenType?: NftTokenType;
}): Promise<NftItem> {
  const client = getPublicClient(params.network);
  const contract = getAddress(params.contractAddress as Address);
  const tokenId = BigInt(params.tokenId);

  let collectionName = truncateAddress(contract);
  let collectionSymbol: string | null = null;
  let tokenType: NftTokenType = params.tokenType ?? 'UNKNOWN';
  let uri: string | null = null;

  try {
    const [name, symbol] = await Promise.all([
      client.readContract({
        address: contract,
        abi: ERC721_ABI,
        functionName: 'name',
      }),
      client.readContract({
        address: contract,
        abi: ERC721_ABI,
        functionName: 'symbol',
      }),
    ]);
    collectionName = name || collectionName;
    collectionSymbol = symbol || null;
  } catch {
    // name/symbol optional
  }

  if (tokenType !== 'ERC1155') {
    try {
      uri = await client.readContract({
        address: contract,
        abi: ERC721_ABI,
        functionName: 'tokenURI',
        args: [tokenId],
      });
      tokenType = 'ERC721';
    } catch {
      // try 1155
    }
  }

  if (!uri) {
    try {
      uri = await client.readContract({
        address: contract,
        abi: ERC1155_ABI,
        functionName: 'uri',
        args: [tokenId],
      });
      tokenType = 'ERC1155';
    } catch {
      // no uri
    }
  }

  const resolvedUri = uri ? resolveTokenUri(uri, params.tokenId) : null;
  const meta = resolvedUri ? await fetchJsonMetadata(resolvedUri) : null;

  return {
    network: params.network,
    contractAddress: contract,
    tokenId: params.tokenId,
    tokenType,
    balance: tokenType === 'ERC1155' ? '1' : '1',
    name: (meta?.name as string) || `#${params.tokenId}`,
    description: (meta?.description as string) || null,
    imageUrl: resolveImageUrl(meta?.image as string | undefined),
    collectionName,
    collectionSymbol,
    source: 'custom',
    rawMetadata: meta,
    updatedAt: Date.now(),
  };
}

function resolveTokenUri(uri: string, tokenId: string): string {
  let out = uri.replace(/\{id\}/gi, tokenId);
  if (out.startsWith('ipfs://')) {
    out = `https://ipfs.io/ipfs/${out.slice('ipfs://'.length)}`;
  }
  return out;
}

function resolveImageUrl(image?: string): string | null {
  if (!image) {
    return null;
  }
  if (image.startsWith('ipfs://')) {
    return `https://ipfs.io/ipfs/${image.slice('ipfs://'.length)}`;
  }
  return image;
}

async function fetchJsonMetadata(
  uri: string,
): Promise<Record<string, unknown> | null> {
  if (uri.startsWith('data:application/json')) {
    try {
      const comma = uri.indexOf(',');
      const payload = uri.slice(comma + 1);
      const json = uri.includes(';base64')
        ? globalThis.atob
          ? globalThis.atob(payload)
          : payload
        : decodeURIComponent(payload);
      return JSON.parse(json) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  try {
    const response = await fetch(uri);
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}
