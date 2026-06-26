import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { SettingsStackParamList } from '@app/navigation/types';
import { AccountsScreen } from '@features/settings/screens/AccountsScreen';
import { ImportAccountScreen } from '@features/settings/screens/ImportAccountScreen';
import { SecurityScreen } from '@features/settings/screens/SecurityScreen';
import { SettingsScreen } from '@features/settings/screens/SettingsScreen';
import { useT } from '@shared/i18n';
import { useAppTheme } from '@shared/theme/useAppTheme';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsStackNavigator() {
  const { t } = useT();
  const { colors, tokens } = useAppTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: tokens.colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }}>
      <Stack.Screen
        name="SettingsMain"
        component={SettingsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Security"
        component={SecurityScreen}
        options={{ title: t('settings.security') }}
      />
      <Stack.Screen
        name="Accounts"
        component={AccountsScreen}
        options={{ title: t('settings.accounts') }}
      />
      <Stack.Screen
        name="ImportAccount"
        component={ImportAccountScreen}
        options={{ title: t('settings.importAccount') }}
      />
    </Stack.Navigator>
  );
}
