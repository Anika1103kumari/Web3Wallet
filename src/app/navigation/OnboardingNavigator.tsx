import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { OnboardingStackParamList } from '@app/navigation/types';
import { CreateWalletScreen } from '@features/onboarding/screens/CreateWalletScreen';
import { ImportWalletScreen } from '@features/onboarding/screens/ImportWalletScreen';
import { WelcomeScreen } from '@features/onboarding/screens/WelcomeScreen';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="CreateWallet" component={CreateWalletScreen} />
      <Stack.Screen name="ImportWallet" component={ImportWalletScreen} />
    </Stack.Navigator>
  );
}
