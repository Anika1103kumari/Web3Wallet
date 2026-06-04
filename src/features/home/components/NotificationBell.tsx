import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAppTheme } from '@shared/theme/useAppTheme';

type NotificationBellProps = {
  onPress?: () => void;
};

export function NotificationBell({ onPress }: NotificationBellProps) {
  const { tokens } = useAppTheme();
  const color = tokens.colors.headerIcon;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.wrap, { backgroundColor: tokens.colors.headerActionBg }]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 3a5 5 0 00-5 5v3.5L5 14.5h14l-2-3V8a5 5 0 00-5-5z"
          stroke={color}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path
          d="M10 18a2 2 0 004 0"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </Svg>
      <View style={[styles.dot, { backgroundColor: tokens.colors.notificationDot }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
});
