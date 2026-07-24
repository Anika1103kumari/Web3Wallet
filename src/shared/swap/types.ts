import type { WalletNetwork } from '@shared/chains/types';

/** 0x native token sentinel (ETH / POL / BNB). */
export const ZEROX_NATIVE_TOKEN =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE' as const;

export type SwapTokenRef = {
  /** Contract address, or native sentinel. */
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoUri: string | null;
  isNative: boolean;
};

export type SwapRouteFill = {
  source: string;
  proportionBps: number;
};

export type SwapQuote = {
  sellToken: string;
  buyToken: string;
  sellAmount: string;
  buyAmount: string;
  minBuyAmount: string;
  /** Estimated price impact percent, null when unknown. */
  priceImpactPercent: number | null;
  /** Network fee in native wei (when provided). */
  gasCostWei: string | null;
  gas: string | null;
  route: SwapRouteFill[];
  /** Allowance target when sell token is ERC-20. */
  allowanceTarget: string | null;
  /** True when an approval is required before swap. */
  needsAllowance: boolean;
  transaction: {
    to: string;
    data: string;
    value: string;
    gas: string | null;
  };
  /** Raw 0x issues / liquidity flag. */
  liquidityAvailable: boolean;
};

/** Networks with 0x Swap API support in this app. */
export const SWAP_SUPPORTED_NETWORKS: readonly WalletNetwork[] = [
  'mainnet',
  'polygon',
  'bsc',
] as const;

export function isSwapSupportedNetwork(
  network: WalletNetwork,
): network is 'mainnet' | 'polygon' | 'bsc' {
  return (SWAP_SUPPORTED_NETWORKS as readonly string[]).includes(network);
}

export function getZeroExChainId(network: WalletNetwork): number | null {
  switch (network) {
    case 'mainnet':
      return 1;
    case 'polygon':
      return 137;
    case 'bsc':
      return 56;
    default:
      return null;
  }
}

export function toZeroExTokenAddress(token: SwapTokenRef): string {
  return token.isNative ? ZEROX_NATIVE_TOKEN : token.address;
}
