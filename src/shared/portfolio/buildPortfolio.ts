import type { AssetPrice } from '@shared/api/prices';

export type PortfolioHolding = {
  id: string;
  symbol: string;
  name: string;
  /** Token contract or `native`. */
  address: string | null;
  balance: number;
  price: number | null;
  change24hPercent: number | null;
  value: number;
};

export type PortfolioSnapshot = {
  holdings: PortfolioHolding[];
  /** Sum of valued holdings. */
  totalValue: number;
  /** Estimated portfolio value 24h ago from per-asset % change. */
  totalValue24hAgo: number;
  /** Weighted portfolio 24h change %. */
  change24hPercent: number | null;
  /** Absolute fiat change over 24h. */
  change24h: number | null;
};

/**
 * Builds a portfolio snapshot from balances + live prices.
 * Holdings without a price contribute 0 to totals (still listed).
 */
export function buildPortfolioSnapshot(params: {
  native: {
    symbol: string;
    name: string;
    balance: number;
    price: AssetPrice | null | undefined;
  };
  tokens: Array<{
    address: string;
    symbol: string;
    name: string;
    balance: number;
    price: AssetPrice | null | undefined;
  }>;
}): PortfolioSnapshot {
  const holdings: PortfolioHolding[] = [];

  const nativePrice = params.native.price?.price ?? null;
  const nativeValue =
    nativePrice != null ? params.native.balance * nativePrice : 0;

  holdings.push({
    id: 'native',
    symbol: params.native.symbol,
    name: params.native.name,
    address: null,
    balance: params.native.balance,
    price: nativePrice,
    change24hPercent: params.native.price?.change24hPercent ?? null,
    value: nativeValue,
  });

  for (const token of params.tokens) {
    const price = token.price?.price ?? null;
    const value = price != null ? token.balance * price : 0;
    holdings.push({
      id: token.address.toLowerCase(),
      symbol: token.symbol,
      name: token.name,
      address: token.address,
      balance: token.balance,
      price,
      change24hPercent: token.price?.change24hPercent ?? null,
      value,
    });
  }

  let totalValue = 0;
  let totalValue24hAgo = 0;
  let valued = 0;

  for (const holding of holdings) {
    totalValue += holding.value;
    if (holding.price == null || holding.value <= 0) {
      continue;
    }
    valued += 1;
    const pct = holding.change24hPercent;
    if (pct == null) {
      totalValue24hAgo += holding.value;
      continue;
    }
    // value_now = value_ago * (1 + pct/100) → value_ago = value_now / (1 + pct/100)
    const divisor = 1 + pct / 100;
    totalValue24hAgo += divisor === 0 ? holding.value : holding.value / divisor;
  }

  if (valued === 0) {
    return {
      holdings,
      totalValue: 0,
      totalValue24hAgo: 0,
      change24hPercent: null,
      change24h: null,
    };
  }

  const change24h = totalValue - totalValue24hAgo;
  const change24hPercent =
    totalValue24hAgo > 0 ? (change24h / totalValue24hAgo) * 100 : null;

  return {
    holdings,
    totalValue,
    totalValue24hAgo,
    change24hPercent,
    change24h,
  };
}
