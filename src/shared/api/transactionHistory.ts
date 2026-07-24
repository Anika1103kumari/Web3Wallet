import { formatEther, formatUnits } from 'viem';

import { getChainConfig } from '@shared/chains/config';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';

export type TxStatus = 'pending' | 'success' | 'failed';

/** One row in history lists and details. */
export type WalletTransaction = {
  id: string;
  hash: string;
  direction: 'in' | 'out';
  /** Human-readable amount (native or token units). */
  amountEth: string;
  counterparty: string;
  timestamp: number;
  symbol?: string;
  tokenAddress?: string | null;
  status?: TxStatus;
  /** Native transfer vs ERC-20. */
  assetType?: 'native' | 'erc20';
  errorMessage?: string;
};

export type HistoryPageKey = {
  sent: string | null;
  received: string | null;
};

export type TransactionHistoryPage = {
  transactions: WalletTransaction[];
  /** Null when both directions are exhausted. */
  nextPageKey: HistoryPageKey | null;
};

type AlchemyTransfer = {
  hash: string;
  from: string;
  to: string;
  value: number | null;
  asset?: string | null;
  category?: string;
  rawContract?: {
    value?: string | null;
    address?: string | null;
    decimal?: string | null;
  };
  metadata?: { blockTimestamp?: string };
};

type AlchemyTransfersResult = {
  transfers: AlchemyTransfer[];
  pageKey?: string;
};

const HISTORY_CATEGORIES = ['external', 'erc20'] as const;
const DEFAULT_PAGE_SIZE = 20;

/** Calls Alchemy-compatible JSON-RPC for transaction history. */
async function alchemyRequest<T>(
  network: WalletNetwork,
  method: string,
  params: unknown,
): Promise<T> {
  const response = await fetch(getRpcUrl(network), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params,
    }),
  });

  const json = (await response.json()) as {
    result?: T;
    error?: { message?: string };
  };

  if (json.error) {
    throw new Error(json.error.message ?? 'RPC request failed');
  }

  return json.result as T;
}

function formatTransferAmount(transfer: AlchemyTransfer): string | null {
  if (transfer.value != null && !Number.isNaN(transfer.value)) {
    return String(transfer.value);
  }

  const raw = transfer.rawContract?.value;
  const decimalsHex = transfer.rawContract?.decimal;
  if (raw && decimalsHex) {
    try {
      const decimals = Number.parseInt(decimalsHex, 16);
      if (!Number.isNaN(decimals)) {
        return formatUnits(BigInt(raw), decimals);
      }
    } catch {
      // fall through
    }
  }

  if (raw) {
    try {
      return formatEther(BigInt(raw));
    } catch {
      return null;
    }
  }

  return null;
}

/** Converts one Alchemy transfer into our list item. */
function mapTransfer(
  transfer: AlchemyTransfer,
  walletAddress: string,
  nativeSymbol: string,
): WalletTransaction | null {
  if (!transfer.hash) {
    return null;
  }

  const amount = formatTransferAmount(transfer);
  if (amount === null) {
    return null;
  }

  const wallet = walletAddress.toLowerCase();
  const isOutgoing = transfer.from.toLowerCase() === wallet;
  const direction = isOutgoing ? 'out' : 'in';
  const counterparty = isOutgoing ? transfer.to : transfer.from;
  const timestamp = transfer.metadata?.blockTimestamp
    ? new Date(transfer.metadata.blockTimestamp).getTime()
    : Date.now();

  const isErc20 =
    transfer.category === 'erc20' || Boolean(transfer.rawContract?.address);
  const tokenAddress = transfer.rawContract?.address
    ? transfer.rawContract.address.toLowerCase()
    : null;

  return {
    id: `${transfer.hash}-${direction}-${tokenAddress ?? 'native'}`,
    hash: transfer.hash,
    direction,
    amountEth: amount,
    counterparty,
    timestamp,
    symbol: transfer.asset || nativeSymbol,
    tokenAddress,
    assetType: isErc20 ? 'erc20' : 'native',
    status: 'success',
  };
}

async function fetchDirection(params: {
  network: WalletNetwork;
  address: string;
  direction: 'sent' | 'received';
  pageSize: number;
  pageKey: string | null;
}): Promise<AlchemyTransfersResult> {
  const { network, address, direction, pageSize, pageKey } = params;
  const maxHex = `0x${pageSize.toString(16)}`;

  const body: Record<string, unknown> = {
    fromBlock: '0x0',
    toBlock: 'latest',
    category: [...HISTORY_CATEGORIES],
    withMetadata: true,
    order: 'desc',
    maxCount: maxHex,
  };

  if (direction === 'sent') {
    body.fromAddress = address;
  } else {
    body.toAddress = address;
  }

  if (pageKey) {
    body.pageKey = pageKey;
  }

  return alchemyRequest<AlchemyTransfersResult>(
    network,
    'alchemy_getAssetTransfers',
    body,
  );
}

/**
 * One page of native + ERC-20 transfers (sent and received), newest first.
 * Pass `pageKey` from the previous page for pagination.
 */
export async function fetchTransactionHistoryPage(params: {
  address: string;
  network: WalletNetwork;
  pageSize?: number;
  pageKey?: HistoryPageKey | null;
}): Promise<TransactionHistoryPage> {
  const {
    address,
    network,
    pageSize = DEFAULT_PAGE_SIZE,
    pageKey = null,
  } = params;

  if (!getChainConfig(network).supportsAlchemyHistory) {
    return { transactions: [], nextPageKey: null };
  }

  const nativeSymbol = getChainConfig(network).nativeSymbol;
  const sentKey = pageKey?.sent ?? null;
  const receivedKey = pageKey?.received ?? null;

  // First page: fetch both. Later: only directions that still have a pageKey.
  const shouldFetchSent = pageKey === null || typeof sentKey === 'string';
  const shouldFetchReceived = pageKey === null || typeof receivedKey === 'string';

  try {
    const [sent, received] = await Promise.all([
      shouldFetchSent
        ? fetchDirection({
            network,
            address,
            direction: 'sent',
            pageSize,
            pageKey: sentKey,
          })
        : Promise.resolve({ transfers: [], pageKey: undefined }),
      shouldFetchReceived
        ? fetchDirection({
            network,
            address,
            direction: 'received',
            pageSize,
            pageKey: receivedKey,
          })
        : Promise.resolve({ transfers: [], pageKey: undefined }),
    ]);

    const combined = [...(sent.transfers ?? []), ...(received.transfers ?? [])];
    const mapped = combined
      .map(item => mapTransfer(item, address, nativeSymbol))
      .filter((item): item is WalletTransaction => item !== null);

    mapped.sort((a, b) => b.timestamp - a.timestamp);

    const seen = new Set<string>();
    const unique: WalletTransaction[] = [];
    for (const tx of mapped) {
      if (!seen.has(tx.id)) {
        seen.add(tx.id);
        unique.push(tx);
      }
    }

    const nextSent = shouldFetchSent ? (sent.pageKey || null) : null;
    const nextReceived = shouldFetchReceived ? (received.pageKey || null) : null;
    const nextPageKey =
      nextSent || nextReceived
        ? { sent: nextSent, received: nextReceived }
        : null;

    return { transactions: unique, nextPageKey };
  } catch {
    return { transactions: [], nextPageKey: null };
  }
}

/** First-page helper for compact home previews. */
export async function fetchRecentTransactions(
  address: string,
  network: WalletNetwork,
  maxCount = 20,
): Promise<WalletTransaction[]> {
  const page = await fetchTransactionHistoryPage({
    address,
    network,
    pageSize: maxCount,
    pageKey: null,
  });
  return page.transactions.slice(0, maxCount);
}
