import { StatusBar } from 'react-native';
import { enableScreens } from 'react-native-screens';

import { WalletBootstrapGate } from '@app/bootstrap/WalletBootstrapGate';
import { RootNavigator } from '@app/navigation/RootNavigator';
import { AppProviders } from '@app/providers/AppProviders';
import { useAppLock } from '@features/security/hooks/useAppLock';
import { useWalletConnectBootstrap } from '@features/walletConnect/hooks/useWalletConnectBootstrap';
import { useAppTheme } from '@shared/theme/useAppTheme';

enableScreens(process.env.NODE_ENV !== 'test');

function ThemedStatusBar() {
  const { isDark, tokens } = useAppTheme();
  return (
    <StatusBar
      barStyle={isDark ? 'light-content' : 'dark-content'}
      translucent={false}
      backgroundColor={tokens.colors.screenBackground}
    />
  );
}

export function AppRoot() {
  return (
    <AppProviders>
      <WalletBootstrapGate>
        <ThemedShell />
      </WalletBootstrapGate>
    </AppProviders>
  );
}

function ThemedShell() {
  useAppLock();
  useWalletConnectBootstrap();

  return (
    <>
      <ThemedStatusBar />
      <RootNavigator />
    </>
  );
}
