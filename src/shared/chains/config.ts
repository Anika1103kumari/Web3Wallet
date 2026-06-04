import type { WalletNetwork } from '@shared/stores/walletStore';
import { mainnet, sepolia, type Chain } from 'viem/chains';

/** Everything the app needs to know about one network. */
export type ChainConfig = {
  id: WalletNetwork;
  /** viem chain object (used for RPC client). */
  chain: Chain;
  chainId: number;
  /** Short label shown in UI (e.g. "Sepolia"). */
  label: string;
  /** Etherscan base URL for transaction links. */
  explorerTxUrl: string;
};

/** Supported networks in the app. */
const CHAINS: Record<WalletNetwork, ChainConfig> = {
  sepolia: {
    id: 'sepolia',
    chain: sepolia,
    chainId: sepolia.id,
    label: 'Sepolia',
    explorerTxUrl: 'https://sepolia.etherscan.io/tx/',
  },
  mainnet: {
    id: 'mainnet',
    chain: mainnet,
    chainId: mainnet.id,
    label: 'Ethereum',
    explorerTxUrl: 'https://etherscan.io/tx/',
  },
};

/** Returns config for the selected network (defaults to Sepolia). */
export function getChainConfig(network: WalletNetwork): ChainConfig {
  return CHAINS[network] ?? CHAINS.sepolia;
}

/** Builds a full explorer link for a transaction hash. */
export function getExplorerTxLink(network: WalletNetwork, txHash: string): string {
  const base = getChainConfig(network).explorerTxUrl;
  return `${base}${txHash}`;
}
