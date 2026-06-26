import { getChainConfig } from '@shared/chains/config';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';
import { formatEther } from 'viem';

/** One row shown on the home transaction list. */
export type WalletTransaction = {
  id: string;
  hash: string;
  direction: 'in' | 'out';
  amountEth: string;
  counterparty: string;
  timestamp: number;
};

type AlchemyTransfer = {
  hash: string;
  from: string;
  to: string;
  value: number | null;
  metadata?: { blockTimestamp?: string };
};

type AlchemyTransfersResult = {
  transfers: AlchemyTransfer[];
};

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

/** Converts one Alchemy transfer into our list item. */
function mapTransfer(
  transfer: AlchemyTransfer,
  walletAddress: string,
): WalletTransaction | null {
  if (!transfer.hash || transfer.value == null) {
    return null;
  }

  const wallet = walletAddress.toLowerCase();
  const isOutgoing = transfer.from.toLowerCase() === wallet;
  const direction = isOutgoing ? 'out' : 'in';
  const counterparty = isOutgoing ? transfer.to : transfer.from;
  const wei = BigInt(transfer.value);
  const amountEth = formatEther(wei);
  const timestamp = transfer.metadata?.blockTimestamp
    ? new Date(transfer.metadata.blockTimestamp).getTime()
    : Date.now();

  return {
    id: `${transfer.hash}-${direction}`,
    hash: transfer.hash,
    direction,
    amountEth,
    counterparty,
    timestamp,
  };
}

/** Loads recent incoming and outgoing native transfers for an address. */
export async function fetchRecentTransactions(
  address: string,
  network: WalletNetwork,
  maxCount = 20,
): Promise<WalletTransaction[]> {
  if (!getChainConfig(network).supportsAlchemyHistory) {
    return [];
  }

  try {
    const maxHex = `0x${maxCount.toString(16)}`;

    const [sent, received] = await Promise.all([
      alchemyRequest<AlchemyTransfersResult>(network, 'alchemy_getAssetTransfers', {
        fromBlock: '0x0',
        toBlock: 'latest',
        fromAddress: address,
        category: ['external'],
        withMetadata: true,
        maxCount: maxHex,
      }),
      alchemyRequest<AlchemyTransfersResult>(network, 'alchemy_getAssetTransfers', {
        fromBlock: '0x0',
        toBlock: 'latest',
        toAddress: address,
        category: ['external'],
        withMetadata: true,
        maxCount: maxHex,
      }),
    ]);

    const combined = [...(sent.transfers ?? []), ...(received.transfers ?? [])];
    const mapped = combined
      .map(item => mapTransfer(item, address))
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

    return unique.slice(0, maxCount);
  } catch {
    return [];
  }
}
