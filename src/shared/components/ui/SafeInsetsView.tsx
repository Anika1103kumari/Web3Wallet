import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Edge = 'top' | 'right' | 'bottom' | 'left';

type SafeInsetsViewProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  /** Which sides get safe-area padding (same idea as SafeAreaView edges). */
  edges?: Edge[];
}>;

/**
 * Applies notch/status-bar padding using a normal View.
 * We use this instead of SafeAreaView because SafeAreaView can crash on
 * Android 14 + React Native New Architecture (Fabric).
 */
export function SafeInsetsView({
  children,
  style,
  edges = ['top', 'left', 'right'],
}: SafeInsetsViewProps) {
  const insets = useSafeAreaInsets();

  const paddingStyle: ViewStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
  };

  return <View style={[styles.flex, paddingStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
