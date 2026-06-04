import {
  ALCHEMY_URL,
  CHAIN_ID,
  COINGECKO_URL,
  NETWORK,
} from '@env';

export const ENV = {
  ALCHEMY_URL: (() => {
    if (!ALCHEMY_URL) throw new Error('Missing ALCHEMY_URL in .env');
    return ALCHEMY_URL;
  })(),
  COINGECKO_URL: (() => {
    if (!COINGECKO_URL) throw new Error('Missing COINGECKO_URL in .env');
    return COINGECKO_URL;
  })(),
  NETWORK: (NETWORK || 'sepolia') as 'sepolia' | 'mainnet',
  CHAIN_ID: Number(CHAIN_ID || 11155111),
} as const;

/** BIP-44 derivation path for the first Ethereum account (not loaded from .env). */
export const DERIVATION_PATH = "m/44'/60'/0'/0/0" as const;
