import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FLOATING_TAB_BAR_BOTTOM_GAP } from '@app/navigation/tabBarLayout';
import { TabBarIcon } from '@shared/components/ui/TabBarIcon';
import { useAppTheme } from '@shared/theme/useAppTheme';

type TabKey = 'home' | 'card' | 'settings' | 'menu';

/** Hide the floating bar on nested stack screens (Send, Security, …). */
function shouldHideTabBar(state: BottomTabBarProps['state']): boolean {
  const tab = state.routes[state.index];
  const stack = tab.state as
    | { index?: number; routes: Array<{ name: string }> }
    | undefined;

  if (!stack || stack.index === undefined) {
    return false;
  }

  const focused = stack.routes[stack.index]?.name;
  if (focused === undefined) {
    return false;
  }

  if (tab.name === 'Home') {
    return focused !== 'HomeMain';
  }

  if (tab.name === 'Settings') {
    return focused !== 'SettingsMain';
  }

  return false;
}

export function PremiumTabBar({ state, navigation }: BottomTabBarProps) {
  const { tokens } = useAppTheme();
  const insets = useSafeAreaInsets();

  if (shouldHideTabBar(state)) {
    return null;
  }

  const homeIndex = state.routes.findIndex(r => r.name === 'Home');
  const settingsIndex = state.routes.findIndex(r => r.name === 'Settings');
  const homeFocused = state.index === homeIndex;
  const settingsFocused = state.index === settingsIndex;

  const tabs: { key: TabKey; focused: boolean; onPress: () => void }[] = [
    {
      key: 'home',
      focused: homeFocused,
      onPress: () => {
        // Always land on Home root so nested Send/History never "stick" across tabs.
        navigation.navigate('Home', { screen: 'HomeMain' });
      },
    },
    {
      key: 'card',
      focused: false,
      onPress: () => navigation.navigate('Home', { screen: 'Receive' }),
    },
    {
      key: 'settings',
      focused: settingsFocused,
      onPress: () => {
        // Always land on Settings hub — never reopen Import Token / nested screens.
        navigation.navigate('Settings', { screen: 'SettingsMain' });
      },
    },
    {
      key: 'menu',
      focused: false,
      onPress: () => navigation.navigate('Home', { screen: 'Swap' }),
    },
  ];

  return (
    <View
      style={[styles.outer, { paddingBottom: insets.bottom + FLOATING_TAB_BAR_BOTTOM_GAP }]}
      pointerEvents="box-none">
      <View
        style={[
          styles.pill,
          {
            backgroundColor: tokens.colors.tabBar,
            borderColor: tokens.colors.tabBarBorder,
          },
          tokens.shadows.tabBar,
        ]}>
        {tabs.map(tab => (
          <Pressable
            key={tab.key}
            accessibilityRole="button"
            onPress={tab.onPress}
            style={styles.tabSlot}>
            <View
              style={[
                styles.iconWrap,
                tab.focused && [
                  styles.iconWrapActive,
                  { backgroundColor: tokens.colors.tabBarActiveCircle },
                ],
              ]}>
              <TabBarIcon
                name={tab.key}
                focused={tab.focused}
                activeColor={
                  tab.focused
                    ? tokens.colors.tabIconOnActiveCircle
                    : tokens.colors.tabIconInactive
                }
                inactiveColor={tokens.colors.tabIconInactive}
                size={22}
              />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '88%',
    maxWidth: 340,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    width: 46,
    height: 46,
    borderRadius: 999,
  },
});
