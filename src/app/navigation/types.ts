import type { NavigatorScreenParams } from '@react-navigation/native';

/** Stack inside the Home tab: Home → Send → ConfirmSend, Home → Receive */
export type HomeStackParamList = {
  HomeMain: undefined;
  Send: undefined;
  ConfirmSend: {
    toAddress: string;
    amountEth: string;
    gasCostEth: string;
  };
  Receive: undefined;
};

export type SettingsStackParamList = {
  SettingsMain: undefined;
  Security: undefined;
  Accounts: undefined;
  ImportAccount: undefined;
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
