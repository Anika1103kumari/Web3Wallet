import { ENV } from '@config/env';
import type { WalletNetwork } from '@shared/chains/types';

/** Resolves the JSON-RPC URL for a network from environment configuration. */
export function getRpcUrl(network: WalletNetwork): string {
  switch (network) {
    case 'sepolia':
      return ENV.ETH_SEPOLIA_RPC_URL;
    case 'mainnet':
      return ENV.ETH_MAINNET_RPC_URL;
    case 'polygon':
      return ENV.POLYGON_RPC_URL;
    case 'polygonAmoy':
      return ENV.POLYGON_AMOY_RPC_URL;
    case 'bsc':
      return ENV.BSC_RPC_URL;
    case 'bscTestnet':
      return ENV.BSC_TESTNET_RPC_URL;
    default: {
      const _exhaustive: never = network;
      return _exhaustive;
    }
  }
}
