import { ENV } from '@config/env';
import { getChainConfig } from '@shared/chains/config';
import type { WalletNetwork } from '@shared/chains/types';
import {
  getZeroExChainId,
  isSwapSupportedNetwork,
  type SwapQuote,
  type SwapRouteFill,
  type SwapTokenRef,
  toZeroExTokenAddress,
} from '@shared/swap/types';

const ZEROX_BASE = 'https://api.0x.org';

type ZeroExQuoteResponse = {
  liquidityAvailable?: boolean;
  buyAmount?: string;
  sellAmount?: string;
  minBuyAmount?: string;
  estimatedPriceImpact?: string | null;
  totalNetworkFee?: string;
  gas?: string;
  issues?: {
    allowance?: {
      actual?: string;
      spender?: string;
    } | null;
    balance?: unknown;
    simulationIncomplete?: boolean;
  };
  route?: {
    fills?: Array<{
      source?: string;
      proportionBps?: string | number;
    }>;
  };
  transaction?: {
    to?: string;
    data?: string;
    value?: string;
    gas?: string;
  };
  /** Older / alternate shapes */
  allowanceTarget?: string;
  to?: string;
  data?: string;
  value?: string;
};

function mapRoute(raw?: ZeroExQuoteResponse['route']): SwapRouteFill[] {
  const fills = raw?.fills ?? [];
  return fills
    .map(fill => ({
      source: fill.source?.trim() || 'Unknown',
      proportionBps: Number(fill.proportionBps ?? 0),
    }))
    .filter(f => f.proportionBps > 0);
}

function parsePriceImpact(raw: string | null | undefined): number | null {
  if (raw == null || raw === '') {
    return null;
  }
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) {
    return null;
  }
  // 0x returns fraction (0.01 = 1%) in some versions, percent in others
  if (Math.abs(n) <= 1) {
    return n * 100;
  }
  return n;
}

/**
 * Fetches a firm 0x allowance-holder quote (includes calldata + gas).
 */
export async function fetchZeroExQuote(params: {
  network: WalletNetwork;
  sellToken: SwapTokenRef;
  buyToken: SwapTokenRef;
  sellAmountWei: string;
  taker: string;
  slippageBps: number;
}): Promise<SwapQuote> {
  if (!isSwapSupportedNetwork(params.network)) {
    throw new Error(
      `Swaps are not available on ${getChainConfig(params.network).label}. Switch to Ethereum, Polygon, or BNB Chain.`,
    );
  }

  const chainId = getZeroExChainId(params.network);
  if (chainId == null) {
    throw new Error('Unsupported swap network');
  }

  if (params.sellAmountWei === '0') {
    throw new Error('Enter an amount to swap');
  }

  const sell = toZeroExTokenAddress(params.sellToken).toLowerCase();
  const buy = toZeroExTokenAddress(params.buyToken).toLowerCase();
  if (sell === buy) {
    throw new Error('Choose two different tokens');
  }

  const url = new URL(`${ZEROX_BASE}/swap/allowance-holder/quote`);
  url.searchParams.set('chainId', String(chainId));
  url.searchParams.set('sellToken', sell);
  url.searchParams.set('buyToken', buy);
  url.searchParams.set('sellAmount', params.sellAmountWei);
  url.searchParams.set('taker', params.taker);
  url.searchParams.set('slippageBps', String(params.slippageBps));

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      '0x-version': 'v2',
      '0x-api-key': ENV.ZEROX_API_KEY,
    },
  });

  const body = (await response.json().catch(() => ({}))) as ZeroExQuoteResponse & {
    message?: string;
    name?: string;
    data?: { details?: Array<{ field?: string; reason?: string }> };
  };

  if (!response.ok) {
    const detail = body.data?.details?.[0];
    const reason =
      detail?.reason ||
      body.message ||
      body.name ||
      `Quote failed (${response.status})`;
    throw new Error(reason);
  }

  const txTo = body.transaction?.to ?? body.to;
  const txData = body.transaction?.data ?? body.data;
  const txValue = body.transaction?.value ?? body.value ?? '0';
  const txGas = body.transaction?.gas ?? body.gas ?? null;

  if (!txTo || !txData) {
    throw new Error('Quote missing transaction data');
  }

  if (body.liquidityAvailable === false) {
    throw new Error('Insufficient liquidity for this swap');
  }

  const allowanceSpender =
    body.issues?.allowance?.spender ?? body.allowanceTarget ?? null;
  const needsAllowance =
    !params.sellToken.isNative && body.issues?.allowance != null;

  return {
    sellToken: sell,
    buyToken: buy,
    sellAmount: body.sellAmount ?? params.sellAmountWei,
    buyAmount: body.buyAmount ?? '0',
    minBuyAmount: body.minBuyAmount ?? body.buyAmount ?? '0',
    priceImpactPercent: parsePriceImpact(body.estimatedPriceImpact),
    gasCostWei: body.totalNetworkFee ?? null,
    gas: txGas,
    route: mapRoute(body.route),
    allowanceTarget: allowanceSpender,
    needsAllowance,
    transaction: {
      to: txTo,
      data: txData,
      value: txValue,
      gas: txGas,
    },
    liquidityAvailable: true,
  };
}

/** Human-readable sell→buy rate from quote amounts. */
export function formatSwapRate(
  quote: SwapQuote,
  sellDecimals: number,
  buyDecimals: number,
  sellSymbol: string,
  buySymbol: string,
): string {
  const sell = Number(quote.sellAmount) / 10 ** sellDecimals;
  const buy = Number(quote.buyAmount) / 10 ** buyDecimals;
  if (!Number.isFinite(sell) || !Number.isFinite(buy) || sell <= 0) {
    return '—';
  }
  const rate = buy / sell;
  return `1 ${sellSymbol} ≈ ${rate.toLocaleString('en-US', {
    maximumFractionDigits: 6,
  })} ${buySymbol}`;
}
