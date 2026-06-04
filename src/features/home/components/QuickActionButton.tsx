import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { AppText } from '@shared/components/ui/AppText';
import { useAppTheme } from '@shared/theme/useAppTheme';

export type QuickActionKey = 'send' | 'bills' | 'exchange' | 'history' | 'more';

type QuickActionButtonProps = {
  actionKey: QuickActionKey;
  label: string;
  onPress: () => void;
};

function ActionIcon({ name, color }: { name: QuickActionKey; color: string }) {
  const size = 24;

  if (name === 'send') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.6} />
        <Path d="M12 8v8M8 12h8" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    );
  }

  if (name === 'bills') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x={4} y={6} width={16} height={12} rx={2} stroke={color} strokeWidth={1.6} />
        <Path d="M4 10h16" stroke={color} strokeWidth={1.6} />
      </Svg>
    );
  }

  if (name === 'exchange') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M7 8h10M14 5l3 3-3 3M17 16H7M10 19l-3-3 3-3"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (name === 'history') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.6} />
        <Path
          d="M12 7v5l3 2"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 12h2M11 12h2M16 12h2"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function QuickActionButton({ actionKey, label, onPress }: QuickActionButtonProps) {
  const { tokens, isDark } = useAppTheme();

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.slot}>
      <View
        style={[
          styles.circle,
          {
            backgroundColor: tokens.colors.quickActionBg,
            borderColor: tokens.colors.quickActionBorder,
            borderWidth: isDark ? 1.5 : 1,
          },
        ]}>
        <ActionIcon name={actionKey} color={tokens.colors.quickActionIcon} />
      </View>
      <AppText variant="caption" color="textOnSheet" align="center">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: {
    alignItems: 'center',
    width: 64,
    gap: 10,
  },
  circle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
