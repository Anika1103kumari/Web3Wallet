import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { RootStackParamList } from '@app/navigation/types';
import { navigationRef } from '@app/navigation/navigationRef';
import { MainTabNavigator } from '@app/navigation/MainTabNavigator';
import { OnboardingNavigator } from '@app/navigation/OnboardingNavigator';
import { Lock } from '@features/security/screens/Lock';
import { useWalletStore } from '@shared/stores/walletStore';
import { useAppTheme } from '@shared/theme/useAppTheme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { navigationTheme } = useAppTheme();
  const isWalletCreated = useWalletStore(state => state.isWalletCreated);
  const isLocked = useWalletStore(state => state.isLocked);

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'none',
        }}>
        {isWalletCreated ? (
          <Stack.Screen name="Main" component={MainTabNavigator} />
        ) : (
          <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
        )}
      </Stack.Navigator>

      {/* Covers the app until user passes biometric unlock */}
      {isWalletCreated && isLocked ? (
        <View style={styles.lockOverlay}>
          <Lock />
        </View>
      ) : null}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
  },
});
