import { getAddress } from 'viem';

import type { WalletNetwork } from '@shared/chains/types';
import type { TokenMetadata } from '@shared/tokens/types';

/** Trust Wallet assets CDN chain slug (mainnets only). */
const TRUST_WALLET_CHAIN: Partial<Record<WalletNetwork, string>> = {
  mainnet: 'ethereum',
  polygon: 'polygon',
  bsc: 'smartchain',
};

/** Builds a best-effort logo URL for a known mainnet token. */
export function getTrustWalletLogoUri(
  network: WalletNetwork,
  address: string,
): string | null {
  const chain = TRUST_WALLET_CHAIN[network];
  if (!chain) {
    return null;
  }
  try {
    const checksummed = getAddress(address);
    return `https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/${chain}/assets/${checksummed}/logo.png`;
  } catch {
    return null;
  }
}

type DefaultTokenSeed = Omit<TokenMetadata, 'network' | 'logoUri'> & {
  logoUri?: string | null;
};

/**
 * Curated defaults per network — shown even at zero balance.
 * Users can hide these; custom imports are separate.
 */
const DEFAULT_SEEDS: Partial<Record<WalletNetwork, DefaultTokenSeed[]>> = {
  mainnet: [
    {
      address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      name: 'USD Coin',
      symbol: 'USDC',
      decimals: 6,
    },
    {
      address: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
      name: 'Tether USD',
      symbol: 'USDT',
      decimals: 6,
    },
    {
      address: '0x6B175474E89094C44Da98b954EedeAC495271d0F',
      name: 'Dai Stablecoin',
      symbol: 'DAI',
      decimals: 18,
    },
    {
      address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
      name: 'Wrapped BTC',
      symbol: 'WBTC',
      decimals: 8,
    },
  ],
  polygon: [
    {
      address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359',
      name: 'USD Coin',
      symbol: 'USDC',
      decimals: 6,
    },
    {
      address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
      name: 'Tether USD',
      symbol: 'USDT',
      decimals: 6,
    },
    {
      address: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063',
      name: 'Dai Stablecoin',
      symbol: 'DAI',
      decimals: 18,
    },
  ],
  bsc: [
    {
      address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d',
      name: 'USD Coin',
      symbol: 'USDC',
      decimals: 18,
    },
    {
      address: '0x55d398326f99059fF775485246999027B3197955',
      name: 'Tether USD',
      symbol: 'USDT',
      decimals: 18,
    },
  ],
  sepolia: [
    // Common Sepolia test USDC (Circle) — may vary by faucet; import custom if needed.
    {
      address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
      name: 'USD Coin',
      symbol: 'USDC',
      decimals: 6,
    },
  ],
};

/** Returns curated default token metadata for a network. */
export function getDefaultTokens(network: WalletNetwork): TokenMetadata[] {
  const seeds = DEFAULT_SEEDS[network] ?? [];
  return seeds.map(seed => {
    const address = getAddress(seed.address);
    return {
      address,
      network,
      name: seed.name,
      symbol: seed.symbol,
      decimals: seed.decimals,
      logoUri: seed.logoUri ?? getTrustWalletLogoUri(network, address) ?? null,
    };
  });
}
