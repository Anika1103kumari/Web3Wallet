import { getChainConfig } from '@shared/chains/config';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';
import {
  createPublicClient,
  formatEther,
  getAddress,
  http,
  type Address,
  type PublicClient,
} from 'viem';

/** One read-only client per network (reused for balance queries). */
const clients: Partial<Record<WalletNetwork, PublicClient>> = {};

/** Returns a viem client for the given network. */
export function getPublicClient(network: WalletNetwork): PublicClient {
  const existing = clients[network];
  if (existing) {
    return existing;
  }

  const { chain } = getChainConfig(network);
  const client = createPublicClient({
    chain,
    transport: http(getRpcUrl(network)),
  });
  clients[network] = client;
  return client;
}

/** Reads native coin balance for an address on the selected network. */
export async function getNativeBalance(
  address: string,
  network: WalletNetwork,
): Promise<string> {
  const client = getPublicClient(network);
  const checksummed: Address = getAddress(address);
  const balanceWei = await client.getBalance({ address: checksummed });
  return formatEther(balanceWei);
}

/** @deprecated Use getNativeBalance — kept for existing call sites. */
export const getEthBalance = getNativeBalance;

/** Latest block number — useful for health checks later. */
export async function getLatestBlock(network: WalletNetwork): Promise<bigint> {
  return getPublicClient(network).getBlockNumber();
}

/** @deprecated Use getPublicClient(network) instead. */
export const publicClient = getPublicClient('sepolia');
