import type { WalletNetwork } from '@shared/chains/types';

/** On-chain ERC-20 metadata (cached after first successful read). */
export type TokenMetadata = {
  address: string;
  network: WalletNetwork;
  name: string;
  symbol: string;
  decimals: number;
  /** Remote logo URL when known (Alchemy / Trust Wallet assets). */
  logoUri: string | null;
};

/** User-managed or curated token entry. */
export type WatchedToken = TokenMetadata & {
  /** How the token entered the watchlist. */
  source: 'default' | 'custom' | 'discovered';
  /** When true, token is excluded from Home (still kept for re-show). */
  hidden: boolean;
  addedAt: number;
};

/** Balance snapshot for UI. */
export type TokenBalance = {
  token: WatchedToken;
  /** Human-readable balance (formatted with token decimals). */
  balance: string;
  /** Raw balance as hex/bigint string for precision if needed. */
  balanceRaw: string;
};

export function tokenStorageKey(network: WalletNetwork, address: string): string {
  return `${network}:${address.toLowerCase()}`;
}
