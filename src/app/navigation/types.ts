import type { NavigatorScreenParams } from '@react-navigation/native';

import type { SwapQuote, SwapTokenRef } from '@shared/swap/types';

/** Stack inside the Home tab: Home → Send → ConfirmSend, Home → Receive, token send */
export type HomeStackParamList = {
  HomeMain: undefined;
  Send:
    | {
        toAddress?: string;
        amountEth?: string;
      }
    | undefined;
  ConfirmSend: {
    toAddress: string;
    amountEth: string;
    gasCostEth: string;
  };
  SendToken: {
    tokenAddress: string;
    symbol: string;
    name: string;
    decimals: number;
    logoUri: string | null;
    balance: string;
    /** Filled when returning from ScanQr. */
    scannedAddress?: string;
  };
  ConfirmSendToken: {
    tokenAddress: string;
    symbol: string;
    name: string;
    decimals: number;
    logoUri: string | null;
    toAddress: string;
    amount: string;
    amountUSD: string;
    gasCostEth: string;
    gasCostUSD: string;
  };
  Receive: undefined;
  History: undefined;
  NftGallery: undefined;
  NftDetails: {
    contractAddress: string;
    tokenId: string;
  };
  Swap: undefined;
  ConfirmSwap: {
    sellToken: SwapTokenRef;
    buyToken: SwapTokenRef;
    sellAmount: string;
    slippageBps: number;
    quote: SwapQuote;
  };
  ScanQr: {
    purpose?: 'any' | 'send' | 'sendToken' | 'walletConnect';
  };
  TransactionDetails: {
    id: string;
    hash: string;
    direction: 'in' | 'out';
    amount: string;
    symbol: string;
    tokenAddress: string | null;
    counterparty: string;
    timestamp: number;
    status: 'pending' | 'success' | 'failed';
    assetType: 'native' | 'erc20';
    errorMessage?: string;
  };
};

export type SettingsStackParamList = {
  SettingsMain: undefined;
  Security: undefined;
  Accounts: undefined;
  ImportAccount: undefined;
  ImportToken: { openedFromHome?: boolean } | undefined;
  ManageTokens: undefined;
  ImportNft: { openedFromHome?: boolean } | undefined;
  WalletConnect: undefined;
  WalletConnectPair: undefined;
  WalletConnectRequest: undefined;
};

export type MainTabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList>;
  Settings: NavigatorScreenParams<SettingsStackParamList>;
};

export type OnboardingStackParamList = {
  Welcome: undefined;
  CreateWallet: undefined;
  ImportWallet: undefined;
};

export type RootStackParamList = {
  Onboarding: NavigatorScreenParams<OnboardingStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
