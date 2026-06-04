import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { PremiumTabBar } from '@app/navigation/PremiumTabBar';
import type { HomeStackParamList, MainTabParamList } from '@app/navigation/types';
import { HomeScreen } from '@features/home/screens/HomeScreen';
import { ReceiveScreen } from '@features/receive/screens/ReceiveScreen';
import { SettingsStackNavigator } from '@app/navigation/SettingsStackNavigator';
import { ConfirmSendScreen } from '@features/send/screens/ConfirmSendScreen';
import { SendScreen } from '@features/send/screens/SendScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();

function HomeTabStack() {
  return (
    <HomeStack.Navigator>
      <HomeStack.Screen
        name="HomeMain"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="Send"
        component={SendScreen}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="ConfirmSend"
        component={ConfirmSendScreen}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="Receive"
        component={ReceiveScreen}
        options={{ headerShown: false }}
      />
    </HomeStack.Navigator>
  );
}

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={props => <PremiumTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tab.Screen name="Home" component={HomeTabStack} options={{ title: 'Home' }} />
      <Tab.Screen
        name="Settings"
        component={SettingsStackNavigator}
        options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  );
}
