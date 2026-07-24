import { defineChain, type Chain } from 'viem';

import type { WalletNetwork } from '@shared/chains/types';

/** Everything the app needs to know about one network. */
export type ChainConfig = {
  id: WalletNetwork;
  /** viem chain object (used for RPC client). */
  chain: Chain;
  chainId: number;
  /** Short label shown in UI (e.g. "Sepolia"). */
  label: string;
  /** Native currency symbol for UI (ETH, POL, BNB, …). */
  nativeSymbol: string;
  /** Block explorer base URL for transaction links. */
  explorerTxUrl: string;
  /** Alchemy-compatible history API is only available on these networks today. */
  supportsAlchemyHistory: boolean;
};

/** Minimal chain defs — avoids pulling the full viem/chains catalog into the bundle. */
const CHAINS: Record<WalletNetwork, ChainConfig> = {
  sepolia: {
    id: 'sepolia',
    chain: defineChain({
      id: 11_155_111,
      name: 'Sepolia',
      nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
      rpcUrls: { default: { http: ['https://rpc.sepolia.org'] } },
    }),
    chainId: 11_155_111,
    label: 'Sepolia',
    nativeSymbol: 'ETH',
    explorerTxUrl: 'https://sepolia.etherscan.io/tx/',
    supportsAlchemyHistory: true,
  },
  mainnet: {
    id: 'mainnet',
    chain: defineChain({
      id: 1,
      name: 'Ethereum',
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      rpcUrls: { default: { http: ['https://cloudflare-eth.com'] } },
    }),
    chainId: 1,
    label: 'Ethereum',
    nativeSymbol: 'ETH',
    explorerTxUrl: 'https://etherscan.io/tx/',
    supportsAlchemyHistory: true,
  },
  polygon: {
    id: 'polygon',
    chain: defineChain({
      id: 137,
      name: 'Polygon',
      nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
      rpcUrls: { default: { http: ['https://polygon-rpc.com'] } },
    }),
    chainId: 137,
    label: 'Polygon',
    nativeSymbol: 'POL',
    explorerTxUrl: 'https://polygonscan.com/tx/',
    supportsAlchemyHistory: true,
  },
  polygonAmoy: {
    id: 'polygonAmoy',
    chain: defineChain({
      id: 80_002,
      name: 'Polygon Amoy',
      nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 },
      rpcUrls: { default: { http: ['https://rpc-amoy.polygon.technology'] } },
    }),
    chainId: 80_002,
    label: 'Polygon Amoy',
    nativeSymbol: 'POL',
    explorerTxUrl: 'https://amoy.polygonscan.com/tx/',
    supportsAlchemyHistory: true,
  },
  bsc: {
    id: 'bsc',
    chain: defineChain({
      id: 56,
      name: 'BNB Smart Chain',
      nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
      rpcUrls: { default: { http: ['https://bsc-dataseed.binance.org'] } },
    }),
    chainId: 56,
    label: 'BNB Chain',
    nativeSymbol: 'BNB',
    explorerTxUrl: 'https://bscscan.com/tx/',
    supportsAlchemyHistory: true,
  },
  bscTestnet: {
    id: 'bscTestnet',
    chain: defineChain({
      id: 97,
      name: 'BNB Smart Chain Testnet',
      nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 },
      rpcUrls: { default: { http: ['https://data-seed-prebsc-1-s1.binance.org:8545'] } },
    }),
    chainId: 97,
    label: 'BNB Testnet',
    nativeSymbol: 'tBNB',
    explorerTxUrl: 'https://testnet.bscscan.com/tx/',
    supportsAlchemyHistory: true,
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

/** Builds an explorer link for an address. */
export function getExplorerAddressLink(
  network: WalletNetwork,
  address: string,
): string {
  const txBase = getChainConfig(network).explorerTxUrl;
  const addressBase = txBase.replace(/\/tx\/?$/, '/address/');
  return `${addressBase}${address}`;
}
