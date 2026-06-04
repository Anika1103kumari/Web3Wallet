import { ENV } from '@config/env';
import { getChainConfig } from '@shared/chains/config';
import type { WalletNetwork } from '@shared/stores/walletStore';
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

/** Returns a viem client for the given network (Sepolia or Mainnet). */
export function getPublicClient(network: WalletNetwork): PublicClient {
  const existing = clients[network];
  if (existing) {
    return existing;
  }

  const { chain } = getChainConfig(network);
  const client = createPublicClient({
    chain,
    transport: http(ENV.ALCHEMY_URL),
  });
  clients[network] = client;
  return client;
}

/** Reads native ETH balance for an address on the selected network. */
export async function getEthBalance(
  address: string,
  network: WalletNetwork,
): Promise<string> {
  const client = getPublicClient(network);
  const checksummed: Address = getAddress(address);
  const balanceWei = await client.getBalance({ address: checksummed });
  return formatEther(balanceWei);
}

/** Latest block number — useful for health checks later. */
export async function getLatestBlock(network: WalletNetwork): Promise<bigint> {
  return getPublicClient(network).getBlockNumber();
}

/** @deprecated Use getPublicClient(network) instead. */
export const publicClient = getPublicClient('sepolia');
