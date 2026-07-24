import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { SettingsStackParamList } from '@app/navigation/types';
import { Accounts } from '@features/settings/screens/Accounts';
import { ImportAccount } from '@features/settings/screens/ImportAccount';
import { ImportNft } from '@features/nfts/screens/ImportNft';
import { ImportToken } from '@features/settings/screens/ImportToken';
import { ManageTokens } from '@features/settings/screens/ManageTokens';
import { Security } from '@features/settings/screens/Security';
import { Settings } from '@features/settings/screens/Settings';
import { WalletConnectPair } from '@features/walletConnect/screens/WalletConnectPair';
import { WalletConnectRequest } from '@features/walletConnect/screens/WalletConnectRequest';
import { WalletConnectSessions } from '@features/walletConnect/screens/WalletConnectSessions';
import { useAppTheme } from '@shared/theme/useAppTheme';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsStackNavigator() {
  const { colors, tokens } = useAppTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: tokens.colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerShown: false,
      }}>
      <Stack.Screen name="SettingsMain" component={Settings} />
      <Stack.Screen name="Security" component={Security} />
      <Stack.Screen name="Accounts" component={Accounts} />
      <Stack.Screen name="ImportAccount" component={ImportAccount} />
      <Stack.Screen name="ImportToken" component={ImportToken} />
      <Stack.Screen name="ManageTokens" component={ManageTokens} />
      <Stack.Screen name="ImportNft" component={ImportNft} />
      <Stack.Screen name="WalletConnect" component={WalletConnectSessions} />
      <Stack.Screen name="WalletConnectPair" component={WalletConnectPair} />
      <Stack.Screen name="WalletConnectRequest" component={WalletConnectRequest} />
    </Stack.Navigator>
  );
}
