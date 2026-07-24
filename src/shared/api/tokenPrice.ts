/**
 * Best-effort USD price for an ERC-20 (Send flows).
 * Prefer `fetchTokenAssetPrices` / portfolio hooks for multi-fiat.
 */
export {
  fetchTokenPriceUsd,
} from '@shared/api/prices';

import { formatFiat, type FiatCurrency } from '@shared/portfolio/fiat';

/** Formats amount × price as fiat. Defaults to USD for legacy callers. */
export function formatFiatAmount(
  amount: string,
  price: number | null,
  fiat: FiatCurrency = 'usd',
): string {
  if (price == null) {
    return '—';
  }
  const value = Number.parseFloat(amount);
  if (Number.isNaN(value)) {
    return '—';
  }
  return formatFiat(value * price, fiat);
}
