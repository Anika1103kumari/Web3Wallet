import {
  formatUnits,
  getAddress,
  isAddress,
  type Address,
} from 'viem';

import { getPublicClient } from '@shared/api/client';
import type { WalletNetwork } from '@shared/chains/types';
import { getRpcUrl } from '@shared/chains/rpc';
import {
  getDefaultTokens,
  getTrustWalletLogoUri,
} from '@shared/tokens/defaultTokens';
import { erc20Abi } from '@shared/tokens/erc20Abi';
import type { TokenMetadata } from '@shared/tokens/types';

export type TokenValidationResult =
  | { ok: true; metadata: TokenMetadata }
  | { ok: false; error: string };

type AlchemyTokenBalance = {
  contractAddress: string;
  tokenBalance: string | null;
};

type AlchemyTokenBalancesResponse = {
  result?: {
    address: string;
    tokenBalances: AlchemyTokenBalance[];
  };
  error?: { message?: string };
};

type AlchemyTokenMetadataResponse = {
  result?: {
    name?: string | null;
    symbol?: string | null;
    decimals?: number | null;
    logo?: string | null;
  };
  error?: { message?: string };
};

function isAlchemyRpc(network: WalletNetwork): boolean {
  try {
    return getRpcUrl(network).includes('alchemy.com');
  } catch {
    return false;
  }
}

async function alchemyRpc<T>(
  network: WalletNetwork,
  method: string,
  params: unknown[],
): Promise<T> {
  const response = await fetch(getRpcUrl(network), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 1,
      jsonrpc: '2.0',
      method,
      params,
    }),
  });

  if (!response.ok) {
    throw new Error(`RPC HTTP ${response.status}`);
  }

  return (await response.json()) as T;
}

/** Returns true when the address has contract bytecode on the network. */
export async function isContractAddress(
  address: string,
  network: WalletNetwork,
): Promise<boolean> {
  if (!isAddress(address)) {
    return false;
  }
  const client = getPublicClient(network);
  const code = await client.getCode({ address: getAddress(address) });
  return Boolean(code && code !== '0x');
}

/**
 * Reads ERC-20 name/symbol/decimals on-chain and validates the contract.
 * Rejects EOAs and non-ERC20 contracts.
 */
export async function validateAndFetchTokenMetadata(
  address: string,
  network: WalletNetwork,
): Promise<TokenValidationResult> {
  if (!isAddress(address)) {
    return { ok: false, error: 'Invalid contract address' };
  }

  const checksummed = getAddress(address);

  try {
    const isContract = await isContractAddress(checksummed, network);
    if (!isContract) {
      return { ok: false, error: 'Address is not a contract on this network' };
    }

    const client = getPublicClient(network);
    const [name, symbol, decimals] = await Promise.all([
      client.readContract({
        address: checksummed,
        abi: erc20Abi,
        functionName: 'name',
      }),
      client.readContract({
        address: checksummed,
        abi: erc20Abi,
        functionName: 'symbol',
      }),
      client.readContract({
        address: checksummed,
        abi: erc20Abi,
        functionName: 'decimals',
      }),
    ]);

    if (typeof decimals !== 'number' || decimals < 0 || decimals > 36) {
      return { ok: false, error: 'Contract is not a valid ERC-20 token' };
    }

    const symbolText = String(symbol ?? '').trim();
    const nameText = String(name ?? '').trim();
    if (!symbolText && !nameText) {
      return { ok: false, error: 'Contract is not a valid ERC-20 token' };
    }

    let logoUri: string | null = getTrustWalletLogoUri(network, checksummed);
    if (isAlchemyRpc(network)) {
      try {
        const meta = await alchemyRpc<AlchemyTokenMetadataResponse>(
          network,
          'alchemy_getTokenMetadata',
          [checksummed],
        );
        if (meta.result?.logo) {
          logoUri = meta.result.logo;
        }
      } catch {
        // Logo enrichment is best-effort.
      }
    }

    return {
      ok: true,
      metadata: {
        address: checksummed,
        network,
        name: nameText || symbolText,
        symbol: symbolText || nameText.slice(0, 8).toUpperCase(),
        decimals,
        logoUri,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Could not read token metadata. Check the address and network.',
    };
  }
}

/** Reads a single ERC-20 balance, formatted with token decimals. */
export async function getErc20Balance(
  ownerAddress: string,
  tokenAddress: string,
  network: WalletNetwork,
  decimals: number,
): Promise<{ balance: string; balanceRaw: string }> {
  const client = getPublicClient(network);
  const raw = await client.readContract({
    address: getAddress(tokenAddress),
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [getAddress(ownerAddress) as Address],
  });

  return {
    balance: formatUnits(raw, decimals),
    balanceRaw: raw.toString(),
  };
}

/**
 * Discovers non-zero ERC-20 balances via Alchemy when available.
 * Returns contract addresses (checksummed) with raw hex balances.
 */
export async function discoverAlchemyTokenBalances(
  ownerAddress: string,
  network: WalletNetwork,
): Promise<Array<{ address: string; balanceRawHex: string }>> {
  if (!isAlchemyRpc(network)) {
    return [];
  }

  try {
    const payload = await alchemyRpc<AlchemyTokenBalancesResponse>(
      network,
      'alchemy_getTokenBalances',
      [getAddress(ownerAddress), 'erc20'],
    );

    const entries = payload.result?.tokenBalances ?? [];
    return entries
      .filter(entry => {
        if (!entry.tokenBalance || entry.tokenBalance === '0x') {
          return false;
        }
        try {
          return BigInt(entry.tokenBalance) > 0n;
        } catch {
          return false;
        }
      })
      .map(entry => ({
        address: getAddress(entry.contractAddress),
        balanceRawHex: entry.tokenBalance as string,
      }));
  } catch {
    return [];
  }
}

/** Fetches metadata for many addresses, preferring cache then on-chain. */
export async function resolveTokenMetadata(
  address: string,
  network: WalletNetwork,
  cache?: TokenMetadata | null,
): Promise<TokenMetadata | null> {
  if (cache && cache.address.toLowerCase() === address.toLowerCase()) {
    return cache;
  }

  const defaults = getDefaultTokens(network);
  const fromDefault = defaults.find(
    t => t.address.toLowerCase() === address.toLowerCase(),
  );
  if (fromDefault) {
    return fromDefault;
  }

  const result = await validateAndFetchTokenMetadata(address, network);
  return result.ok ? result.metadata : null;
}

export type FetchedTokenBalanceRow = {
  metadata: TokenMetadata;
  balance: string;
  balanceRaw: string;
  source: 'default' | 'custom' | 'discovered';
};

/**
 * Loads balances for watched tokens and optionally discovers others via Alchemy.
 */
export async function fetchTokenBalancesForAccount(params: {
  ownerAddress: string;
  network: WalletNetwork;
  watched: Array<{
    metadata: TokenMetadata;
    source: 'default' | 'custom' | 'discovered';
    hidden: boolean;
  }>;
  metadataCache: Record<string, TokenMetadata>;
}): Promise<FetchedTokenBalanceRow[]> {
  const { ownerAddress, network, watched, metadataCache } = params;
  const visibleWatched = watched.filter(t => !t.hidden);
  const byAddress = new Map<string, FetchedTokenBalanceRow>();

  // 1) Watched tokens (defaults + customs) — always queried.
  await Promise.all(
    visibleWatched.map(async entry => {
      try {
        const { balance, balanceRaw } = await getErc20Balance(
          ownerAddress,
          entry.metadata.address,
          network,
          entry.metadata.decimals,
        );
        byAddress.set(entry.metadata.address.toLowerCase(), {
          metadata: entry.metadata,
          balance,
          balanceRaw,
          source: entry.source,
        });
      } catch {
        byAddress.set(entry.metadata.address.toLowerCase(), {
          metadata: entry.metadata,
          balance: '0',
          balanceRaw: '0',
          source: entry.source,
        });
      }
    }),
  );

  // 2) Discover additional non-zero holdings via Alchemy.
  const discovered = await discoverAlchemyTokenBalances(ownerAddress, network);
  await Promise.all(
    discovered.map(async item => {
      const key = item.address.toLowerCase();
      if (byAddress.has(key)) {
        return;
      }

      // Skip if user explicitly hid this token.
      const hiddenEntry = watched.find(
        t =>
          t.hidden && t.metadata.address.toLowerCase() === key,
      );
      if (hiddenEntry) {
        return;
      }

      const cacheKey = `${network}:${key}`;
      const metadata = await resolveTokenMetadata(
        item.address,
        network,
        metadataCache[cacheKey] ?? null,
      );
      if (!metadata) {
        return;
      }

      let balance: string;
      let balanceRaw: string;
      try {
        balance = formatUnits(BigInt(item.balanceRawHex), metadata.decimals);
        balanceRaw = BigInt(item.balanceRawHex).toString();
      } catch {
        const fetched = await getErc20Balance(
          ownerAddress,
          metadata.address,
          network,
          metadata.decimals,
        );
        balance = fetched.balance;
        balanceRaw = fetched.balanceRaw;
      }

      byAddress.set(key, {
        metadata,
        balance,
        balanceRaw,
        source: 'discovered',
      });
    }),
  );

  return Array.from(byAddress.values()).sort((a, b) => {
    const aNum = Number.parseFloat(a.balance);
    const bNum = Number.parseFloat(b.balance);
    if (aNum !== bNum) {
      return (Number.isNaN(bNum) ? 0 : bNum) - (Number.isNaN(aNum) ? 0 : aNum);
    }
    return a.metadata.symbol.localeCompare(b.metadata.symbol);
  });
}
