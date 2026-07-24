import { useQuery } from '@tanstack/react-query';
import { parseUnits } from 'viem';

import { fetchZeroExQuote } from '@shared/api/zeroEx';
import { queryKeys } from '@shared/api/queryKeys';
import type { WalletNetwork } from '@shared/chains/types';
import type { SwapTokenRef } from '@shared/swap/types';

const STALE_MS = 15_000;

/**
 * Debounced firm quote from 0x. Disabled until amount + tokens are valid.
 */
export function useSwapQuote(params: {
  network: WalletNetwork;
  sellToken: SwapTokenRef | null;
  buyToken: SwapTokenRef | null;
  sellAmount: string;
  slippageBps: number;
  taker: string | null;
  enabled?: boolean;
}) {
  const amountTrimmed = params.sellAmount.trim();
  const amountOk =
    amountTrimmed.length > 0 &&
    Number.parseFloat(amountTrimmed) > 0 &&
    params.sellToken != null;

  let sellAmountWei = '0';
  if (amountOk && params.sellToken) {
    try {
      sellAmountWei = parseUnits(
        amountTrimmed,
        params.sellToken.decimals,
      ).toString();
    } catch {
      sellAmountWei = '0';
    }
  }

  const ready =
    params.enabled !== false &&
    params.taker != null &&
    params.sellToken != null &&
    params.buyToken != null &&
    sellAmountWei !== '0' &&
    params.sellToken.address.toLowerCase() !==
      params.buyToken.address.toLowerCase();

  return useQuery({
    queryKey: queryKeys.swapQuote(
      params.network,
      params.sellToken?.address ?? 'none',
      params.buyToken?.address ?? 'none',
      sellAmountWei,
      params.slippageBps,
      params.taker ?? 'none',
    ),
    queryFn: () =>
      fetchZeroExQuote({
        network: params.network,
        sellToken: params.sellToken as SwapTokenRef,
        buyToken: params.buyToken as SwapTokenRef,
        sellAmountWei,
        taker: params.taker as string,
        slippageBps: params.slippageBps,
      }),
    enabled: ready,
    staleTime: STALE_MS,
    refetchInterval: ready ? 20_000 : false,
    retry: 1,
  });
}
