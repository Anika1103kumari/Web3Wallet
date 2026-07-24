import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StackActions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { PremiumTabBar } from '@app/navigation/PremiumTabBar';
import type { HomeStackParamList, MainTabParamList } from '@app/navigation/types';
import { History } from '@features/history/screens/History';
import { TransactionDetails } from '@features/history/screens/TransactionDetails';
import { Home } from '@features/home/screens/Home';
import { NftDetails } from '@features/nfts/screens/NftDetails';
import { NftGallery } from '@features/nfts/screens/NftGallery';
import { Receive } from '@features/receive/screens/Receive';
import { ScanQr } from '@features/scan/screens/ScanQr';
import { SettingsStackNavigator } from '@app/navigation/SettingsStackNavigator';
import { ConfirmSend } from '@features/send/screens/ConfirmSend';
import { ConfirmSendToken } from '@features/send/screens/ConfirmSendToken';
import { Send } from '@features/send/screens/Send';
import { SendToken } from '@features/send/screens/SendToken';
import { ConfirmSwap } from '@features/swap/screens/ConfirmSwap';
import { Swap } from '@features/swap/screens/Swap';

const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();

function HomeTabStack() {
  return (
    <HomeStack.Navigator>
      <HomeStack.Screen
        name="HomeMain"
        component={Home}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="Send"
        component={Send}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="ConfirmSend"
        component={ConfirmSend}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="SendToken"
        component={SendToken}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="ConfirmSendToken"
        component={ConfirmSendToken}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="Receive"
        component={Receive}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="History"
        component={History}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="NftGallery"
        component={NftGallery}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="NftDetails"
        component={NftDetails}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="Swap"
        component={Swap}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="ConfirmSwap"
        component={ConfirmSwap}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="ScanQr"
        component={ScanQr}
        options={{ headerShown: false }}
      />
      <HomeStack.Screen
        name="TransactionDetails"
        component={TransactionDetails}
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
        listeners={({ navigation, route }) => ({
          // Leaving Settings clears nested screens (Import Token, Security, …)
          // so the next visit always opens the Settings hub — not a stale page.
          blur: () => {
            const stackState = (
              route as typeof route & {
                state?: { index?: number; key?: string };
              }
            ).state;
            if (
              stackState &&
              typeof stackState.index === 'number' &&
              stackState.index > 0 &&
              stackState.key
            ) {
              navigation.dispatch({
                ...StackActions.popToTop(),
                target: stackState.key,
              });
            }
          },
        })}
      />
    </Tab.Navigator>
  );
}
