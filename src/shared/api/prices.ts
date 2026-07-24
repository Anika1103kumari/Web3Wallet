import type { WalletNetwork } from '@shared/chains/types';
import type { FiatCurrency } from '@shared/portfolio/fiat';

const COINGECKO_BASE = 'https://api.coingecko.com/api/v3';

/** CoinGecko platform ids for ERC-20 contract lookups. */
const PLATFORM_BY_NETWORK: Partial<Record<WalletNetwork, string>> = {
  mainnet: 'ethereum',
  polygon: 'polygon-pos',
  bsc: 'binance-smart-chain',
};

/** Native coin id used for spot + chart (testnets mirror mainnet assets). */
const NATIVE_COIN_ID: Record<WalletNetwork, string> = {
  mainnet: 'ethereum',
  sepolia: 'ethereum',
  polygon: 'polygon-ecosystem-token',
  polygonAmoy: 'polygon-ecosystem-token',
  bsc: 'binancecoin',
  bscTestnet: 'binancecoin',
};

/** Well-known stables track $1 in any fiat via USD peg (approx). */
const STABLE_SYMBOLS = new Set([
  'USDC',
  'USDT',
  'DAI',
  'BUSD',
  'USDC.E',
  'USDCE',
  'FDUSD',
]);

export type AssetPrice = {
  /** Spot price in the selected fiat. */
  price: number;
  /** Absolute 24h change in fiat (price * change%/100). */
  change24h: number | null;
  /** Relative 24h change percent. */
  change24hPercent: number | null;
};

export type PricePoint = {
  timestamp: number;
  value: number;
};

function priceKey(fiat: FiatCurrency): string {
  return fiat;
}

function changeKey(fiat: FiatCurrency): string {
  return `${fiat}_24h_change`;
}

/**
 * Spot + 24h change for the network's native coin in the selected fiat.
 */
export async function fetchNativeAssetPrice(
  network: WalletNetwork,
  fiat: FiatCurrency,
): Promise<AssetPrice> {
  const id = NATIVE_COIN_ID[network];
  const url =
    `${COINGECKO_BASE}/simple/price` +
    `?ids=${encodeURIComponent(id)}` +
    `&vs_currencies=${fiat}` +
    '&include_24hr_change=true';

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Native price failed (${response.status})`);
  }

  const data = (await response.json()) as Record<
    string,
    Record<string, number | undefined>
  >;
  const row = data[id];
  const price = row?.[priceKey(fiat)];
  if (typeof price !== 'number' || Number.isNaN(price) || price <= 0) {
    throw new Error('Invalid native price');
  }

  const changePct = row?.[changeKey(fiat)];
  const pct =
    typeof changePct === 'number' && Number.isFinite(changePct)
      ? changePct
      : null;

  return {
    price,
    change24hPercent: pct,
    change24h: pct == null ? null : (price * pct) / 100,
  };
}

/**
 * Batch ERC-20 prices for one network. Missing contracts are omitted.
 * Stables return ~1 USD converted via the native USD rate when fiat ≠ usd —
 * we approximate stables as 1 unit of fiat USD-peg using a parallel USD fetch
 * only when needed; for simplicity stables = price of 1 USD in selected fiat
 * via CoinGecko when fiat !== 'usd'.
 */
export async function fetchTokenAssetPrices(params: {
  network: WalletNetwork;
  fiat: FiatCurrency;
  tokens: Array<{ address: string; symbol: string }>;
}): Promise<Record<string, AssetPrice>> {
  const { network, fiat, tokens } = params;
  const result: Record<string, AssetPrice> = {};

  if (tokens.length === 0) {
    return result;
  }

  const stables = tokens.filter(t => STABLE_SYMBOLS.has(t.symbol.toUpperCase()));
  const priced = tokens.filter(t => !STABLE_SYMBOLS.has(t.symbol.toUpperCase()));

  if (stables.length > 0) {
    const usdInFiat = fiat === 'usd' ? 1 : await fetchUsdToFiat(fiat);
    for (const token of stables) {
      result[token.address.toLowerCase()] = {
        price: usdInFiat,
        change24hPercent: 0,
        change24h: 0,
      };
    }
  }

  const platform = PLATFORM_BY_NETWORK[network];
  if (!platform || priced.length === 0) {
    return result;
  }

  // CoinGecko allows comma-separated contracts; chunk to stay under URL limits.
  const chunkSize = 40;
  for (let i = 0; i < priced.length; i += chunkSize) {
    const chunk = priced.slice(i, i + chunkSize);
    const addresses = chunk.map(t => t.address.toLowerCase()).join(',');
    const url =
      `${COINGECKO_BASE}/simple/token_price/${platform}` +
      `?contract_addresses=${encodeURIComponent(addresses)}` +
      `&vs_currencies=${fiat}` +
      '&include_24hr_change=true';

    const response = await fetch(url);
    if (!response.ok) {
      continue;
    }

    const data = (await response.json()) as Record<
      string,
      Record<string, number | undefined>
    >;

    for (const token of chunk) {
      const key = token.address.toLowerCase();
      const row = data[key];
      const price = row?.[priceKey(fiat)];
      if (typeof price !== 'number' || Number.isNaN(price) || price <= 0) {
        continue;
      }
      const changePct = row?.[changeKey(fiat)];
      const pct =
        typeof changePct === 'number' && Number.isFinite(changePct)
          ? changePct
          : null;
      result[key] = {
        price,
        change24hPercent: pct,
        change24h: pct == null ? null : (price * pct) / 100,
      };
    }
  }

  return result;
}

/** Approximate 1 USD in the selected fiat (for stablecoin peg). */
async function fetchUsdToFiat(fiat: FiatCurrency): Promise<number> {
  if (fiat === 'usd') {
    return 1;
  }
  // Use tether as a USD proxy when converting stables into other fiats.
  const url =
    `${COINGECKO_BASE}/simple/price?ids=tether&vs_currencies=${fiat}`;
  const response = await fetch(url);
  if (!response.ok) {
    return 1;
  }
  const data = (await response.json()) as {
    tether?: Record<string, number | undefined>;
  };
  const price = data.tether?.[fiat];
  return typeof price === 'number' && price > 0 ? price : 1;
}

/**
 * Historical market chart for the network native coin.
 * `days`: 1 | 7 | 30 | 90 | 'max' style number.
 */
export async function fetchNativePriceHistory(params: {
  network: WalletNetwork;
  fiat: FiatCurrency;
  days: number;
}): Promise<PricePoint[]> {
  const id = NATIVE_COIN_ID[params.network];
  const url =
    `${COINGECKO_BASE}/coins/${encodeURIComponent(id)}/market_chart` +
    `?vs_currency=${params.fiat}&days=${params.days}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Price history failed (${response.status})`);
  }

  const data = (await response.json()) as {
    prices?: Array<[number, number]>;
  };

  if (!Array.isArray(data.prices)) {
    return [];
  }

  return data.prices.map(([timestamp, value]) => ({ timestamp, value }));
}

/**
 * Historical chart for an ERC-20 contract (mainnets only).
 */
export async function fetchTokenPriceHistory(params: {
  network: WalletNetwork;
  tokenAddress: string;
  fiat: FiatCurrency;
  days: number;
}): Promise<PricePoint[]> {
  const platform = PLATFORM_BY_NETWORK[params.network];
  if (!platform) {
    return [];
  }

  const url =
    `${COINGECKO_BASE}/coins/${platform}/contract/` +
    `${params.tokenAddress.toLowerCase()}/market_chart` +
    `?vs_currency=${params.fiat}&days=${params.days}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Token history failed (${response.status})`);
  }

  const data = (await response.json()) as {
    prices?: Array<[number, number]>;
  };

  if (!Array.isArray(data.prices)) {
    return [];
  }

  return data.prices.map(([timestamp, value]) => ({ timestamp, value }));
}

/** Back-compat helper used by Send flows. */
export async function fetchTokenPriceUsd(params: {
  network: WalletNetwork;
  tokenAddress: string;
  symbol: string;
}): Promise<number | null> {
  try {
    const map = await fetchTokenAssetPrices({
      network: params.network,
      fiat: 'usd',
      tokens: [{ address: params.tokenAddress, symbol: params.symbol }],
    });
    return map[params.tokenAddress.toLowerCase()]?.price ?? null;
  } catch {
    return null;
  }
}

export function getNativeCoinId(network: WalletNetwork): string {
  return NATIVE_COIN_ID[network];
}

export function getPricePlatform(network: WalletNetwork): string | undefined {
  return PLATFORM_BY_NETWORK[network];
}
