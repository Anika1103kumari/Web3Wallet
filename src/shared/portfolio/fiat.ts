/** Supported display fiat currencies (CoinGecko `vs_currency` codes). */
export const FIAT_CURRENCIES = [
  { code: 'usd', label: 'US Dollar', symbol: '$' },
  { code: 'eur', label: 'Euro', symbol: '€' },
  { code: 'gbp', label: 'British Pound', symbol: '£' },
  { code: 'inr', label: 'Indian Rupee', symbol: '₹' },
  { code: 'jpy', label: 'Japanese Yen', symbol: '¥' },
  { code: 'aed', label: 'UAE Dirham', symbol: 'د.إ' },
] as const;

export type FiatCurrency = (typeof FIAT_CURRENCIES)[number]['code'];

const FIAT_BY_CODE = Object.fromEntries(
  FIAT_CURRENCIES.map(item => [item.code, item]),
) as Record<FiatCurrency, (typeof FIAT_CURRENCIES)[number]>;

export function isFiatCurrency(value: string): value is FiatCurrency {
  return value in FIAT_BY_CODE;
}

export function getFiatMeta(code: FiatCurrency) {
  return FIAT_BY_CODE[code];
}

const LOCALE_BY_FIAT: Record<FiatCurrency, string> = {
  usd: 'en-US',
  eur: 'de-DE',
  gbp: 'en-GB',
  inr: 'en-IN',
  jpy: 'ja-JP',
  aed: 'en-AE',
};

/** Formats a fiat amount with the currency symbol for the selected fiat. */
export function formatFiat(
  amount: number | null | undefined,
  fiat: FiatCurrency,
  options?: { compact?: boolean },
): string {
  if (amount == null || Number.isNaN(amount)) {
    return '—';
  }

  const meta = getFiatMeta(fiat);
  const maxDigits = fiat === 'jpy' ? 0 : 2;
  const minDigits = fiat === 'jpy' ? 0 : 2;

  if (options?.compact && Math.abs(amount) >= 1_000_000) {
    return `${meta.symbol}${(amount / 1_000_000).toLocaleString(LOCALE_BY_FIAT[fiat], {
      maximumFractionDigits: 2,
    })}M`;
  }

  return `${meta.symbol}${amount.toLocaleString(LOCALE_BY_FIAT[fiat], {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  })}`;
}

/** Formats a signed 24h percent change, e.g. "+2.4%" / "-1.1%". */
export function formatPercentChange(change: number | null | undefined): string {
  if (change == null || Number.isNaN(change)) {
    return '—';
  }
  const sign = change > 0 ? '+' : '';
  return `${sign}${change.toFixed(2)}%`;
}
