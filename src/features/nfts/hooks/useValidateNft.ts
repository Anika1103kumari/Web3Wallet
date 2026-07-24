import { useQuery } from '@tanstack/react-query';
import { isAddress } from 'viem';

import { validateOwnedNft } from '@shared/api/nfts';
import { queryKeys } from '@shared/api/queryKeys';
import type { WalletNetwork } from '@shared/chains/types';
import type { NftItem } from '@shared/nfts/types';
import { useActiveAccount } from '@shared/stores/accountsStore';

/**
 * Debounced import validation: ownership check + metadata for contract + tokenId.
 */
export function useValidateNft(
  contractAddress: string,
  tokenId: string,
  network: WalletNetwork,
  enabled: boolean,
) {
  const active = useActiveAccount();
  const owner = active?.address ?? null;

  const trimmedContract = contractAddress.trim();
  const trimmedId = tokenId.trim();
  const canQuery =
    enabled &&
    owner !== null &&
    isAddress(trimmedContract) &&
    /^\d+$/.test(trimmedId);

  const query = useQuery({
    queryKey: queryKeys.nftMetadata(
      network,
      trimmedContract,
      trimmedId,
    ),
    queryFn: (): Promise<NftItem> =>
      validateOwnedNft({
        network,
        owner: owner as string,
        contractAddress: trimmedContract,
        tokenId: trimmedId,
      }),
    enabled: canQuery,
    staleTime: 60_000,
    retry: 1,
  });

  return {
    nft: query.data ?? null,
    isValidating: query.isFetching,
    isSuccess: query.isSuccess,
    error:
      !owner && enabled
        ? 'No active wallet'
        : trimmedContract.length > 0 && !isAddress(trimmedContract)
          ? 'Invalid contract address'
          : trimmedId.length > 0 && !/^\d+$/.test(trimmedId)
            ? 'Token ID must be a number'
            : query.error instanceof Error
              ? query.error.message
              : query.error
                ? 'Could not load NFT'
                : null,
  };
}
