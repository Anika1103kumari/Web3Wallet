import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from '@app/navigation/types';

/** Root navigation ref — used to open WC request screens from service listeners. */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

/** Navigates to the WalletConnect request screen inside Settings when possible. */
export function navigateToWalletConnectRequest() {
  if (!navigationRef.isReady()) {
    return;
  }
  navigationRef.navigate('Main', {
    screen: 'Settings',
    params: { screen: 'WalletConnectRequest' },
  });
}
