import {
  BSC_RPC_URL,
  BSC_TESTNET_RPC_URL,
  COINGECKO_URL,
  ETH_MAINNET_RPC_URL,
  ETH_SEPOLIA_RPC_URL,
  POLYGON_AMOY_RPC_URL,
  POLYGON_RPC_URL,
} from '@env';

function requireEnv(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(`Missing ${name} in .env`);
  }
  return value;
}

export const ENV = {
  ETH_SEPOLIA_RPC_URL: requireEnv(ETH_SEPOLIA_RPC_URL, 'ETH_SEPOLIA_RPC_URL'),
  ETH_MAINNET_RPC_URL: requireEnv(ETH_MAINNET_RPC_URL, 'ETH_MAINNET_RPC_URL'),
  POLYGON_RPC_URL: requireEnv(POLYGON_RPC_URL, 'POLYGON_RPC_URL'),
  POLYGON_AMOY_RPC_URL: requireEnv(POLYGON_AMOY_RPC_URL, 'POLYGON_AMOY_RPC_URL'),
  BSC_RPC_URL: requireEnv(BSC_RPC_URL, 'BSC_RPC_URL'),
  BSC_TESTNET_RPC_URL: requireEnv(BSC_TESTNET_RPC_URL, 'BSC_TESTNET_RPC_URL'),
  COINGECKO_URL: requireEnv(COINGECKO_URL, 'COINGECKO_URL'),
} as const;

/** BIP-44 derivation path for the first Ethereum account (not loaded from .env). */
export const DERIVATION_PATH = "m/44'/60'/0'/0/0" as const;
