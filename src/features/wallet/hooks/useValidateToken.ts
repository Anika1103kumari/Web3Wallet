import { useQuery } from '@tanstack/react-query';
import { isAddress } from 'viem';

import { validateAndFetchTokenMetadata } from '@shared/api/tokens';
import { queryKeys } from '@shared/api/queryKeys';
import type { WalletNetwork } from '@shared/chains/types';
import type { TokenMetadata } from '@shared/tokens/types';

export type UseValidateTokenResult = {
  metadata: TokenMetadata | null;
  isValidating: boolean;
  error: string | null;
  isSuccess: boolean;
};

/**
 * Validates an ERC-20 contract address on the given network.
 * Debounce address input in the UI before enabling this query.
 */
export function useValidateToken(
  address: string,
  network: WalletNetwork,
  enabled: boolean,
): UseValidateTokenResult {
  const trimmed = address.trim();
  const canQuery = enabled && trimmed.length > 0 && isAddress(trimmed);

  const query = useQuery({
    queryKey: canQuery
      ? queryKeys.tokenMetadata(trimmed, network)
      : ['tokenMetadata', 'idle'],
    queryFn: async () => {
      const result = await validateAndFetchTokenMetadata(trimmed, network);
      if (!result.ok) {
        throw new Error(result.error);
      }
      return result.metadata;
    },
    enabled: canQuery,
    retry: 1,
    staleTime: 60_000,
  });

  return {
    metadata: query.data ?? null,
    isValidating: canQuery && (query.isLoading || query.isFetching),
    error: query.isError
      ? query.error instanceof Error
        ? query.error.message
        : 'Validation failed'
      : !trimmed
        ? null
        : !isAddress(trimmed)
          ? 'Invalid contract address'
          : null,
    isSuccess: query.isSuccess && Boolean(query.data),
  };
}
