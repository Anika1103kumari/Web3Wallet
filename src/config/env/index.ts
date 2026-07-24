import {
  BSC_RPC_URL,
  BSC_TESTNET_RPC_URL,
  COINGECKO_URL,
  ETH_MAINNET_RPC_URL,
  ETH_SEPOLIA_RPC_URL,
  POLYGON_AMOY_RPC_URL,
  POLYGON_RPC_URL,
  WALLETCONNECT_PROJECT_ID,
  ZEROX_API_KEY,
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
  /** Reown Cloud project id — required for WalletConnect relay. */
  WALLETCONNECT_PROJECT_ID: requireEnv(
    WALLETCONNECT_PROJECT_ID,
    'WALLETCONNECT_PROJECT_ID',
  ),
  /** 0x Swap API key — https://dashboard.0x.org */
  ZEROX_API_KEY: requireEnv(ZEROX_API_KEY, 'ZEROX_API_KEY'),
} as const;

/** BIP-44 derivation path for the first Ethereum account (not loaded from .env). */
export const DERIVATION_PATH = "m/44'/60'/0'/0/0" as const;
