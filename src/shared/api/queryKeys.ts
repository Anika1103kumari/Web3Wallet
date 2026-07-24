import type { WalletNetwork } from '@shared/stores/walletStore';
import type { FiatCurrency } from '@shared/portfolio/fiat';

/** React Query keys — keeps cache names in one place. */
export const queryKeys = {
  balance: (address: string, network: WalletNetwork) =>
    ['balance', network, address] as const,
  /** Infinite transaction history (native + ERC-20). */
  transactionHistory: (address: string, network: WalletNetwork) =>
    ['transactionHistory', network, address] as const,
  /** @deprecated Prefer transactionHistory — kept for invalidate compatibility. */
  transactions: (address: string, network: WalletNetwork) =>
    ['transactionHistory', network, address] as const,
  ethPrice: () => ['ethPrice'] as const,
  tokenBalances: (address: string, network: WalletNetwork) =>
    ['tokenBalances', network, address] as const,
  tokenMetadata: (address: string, network: WalletNetwork) =>
    ['tokenMetadata', network, address.toLowerCase()] as const,
  /** Native + ERC-20 spot prices (incl. 24h change) for a network/fiat. */
  assetPrices: (
    network: WalletNetwork,
    fiat: FiatCurrency,
    tokenKey: string,
  ) => ['assetPrices', network, fiat, tokenKey] as const,
  /** Historical price series for charts. */
  priceHistory: (
    network: WalletNetwork,
    fiat: FiatCurrency,
    assetId: string,
    days: number,
  ) => ['priceHistory', network, fiat, assetId, days] as const,
  /** Owned NFTs for an address on a network. */
  nfts: (address: string, network: WalletNetwork) =>
    ['nfts', network, address] as const,
  /** Single NFT metadata (import / details). */
  nftMetadata: (
    network: WalletNetwork,
    contractAddress: string,
    tokenId: string,
  ) =>
    [
      'nftMetadata',
      network,
      contractAddress.toLowerCase(),
      tokenId,
    ] as const,
  /** 0x swap quote for a sell→buy pair. */
  swapQuote: (
    network: WalletNetwork,
    sellToken: string,
    buyToken: string,
    sellAmount: string,
    slippageBps: number,
    taker: string,
  ) =>
    [
      'swapQuote',
      network,
      sellToken.toLowerCase(),
      buyToken.toLowerCase(),
      sellAmount,
      slippageBps,
      taker.toLowerCase(),
    ] as const,
};
