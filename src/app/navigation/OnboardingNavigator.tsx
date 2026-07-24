import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { OnboardingStackParamList } from '@app/navigation/types';
import { CreateWallet } from '@features/onboarding/screens/CreateWallet';
import { ImportWallet } from '@features/onboarding/screens/ImportWallet';
import { Welcome } from '@features/onboarding/screens/Welcome';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Welcome"
      screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={Welcome} />
      <Stack.Screen name="CreateWallet" component={CreateWallet} />
      <Stack.Screen name="ImportWallet" component={ImportWallet} />
    </Stack.Navigator>
  );
}
