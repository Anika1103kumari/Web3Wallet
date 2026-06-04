import { useMemo, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText, type AppTextColor } from '@shared/components/ui/AppText';
import { useAppTheme } from '@shared/theme/useAppTheme';

const PRESS_SCALE = 0.98;
const PRESS_DURATION_MS = 100;

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  variant,
  size = 'lg',
  loading = false,
  disabled = false,
  leftIcon,
  fullWidth = true,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const { tokens } = useAppTheme();
  const scale = useSharedValue(1);

  const isDisabled = disabled || loading;

  const { containerStyle, labelColor } = useMemo(() => {
    const { colors, radius, shadows } = tokens;
    const heights = { sm: 44, md: 50, lg: 54 } as const;
    const height = heights[size];

    const base = {
      height,
      paddingHorizontal: 22,
      borderRadius: radius.lg,
    };

    if (variant === 'primary') {
      if (isDisabled) {
        return {
          containerStyle: {
            ...base,
            backgroundColor: colors.buttonPrimaryDisabledBg,
            borderWidth: 0,
          },
          labelColor: 'buttonPrimaryDisabledText' as AppTextColor,
        };
      }
      return {
        containerStyle: {
          ...base,
          backgroundColor: colors.accent,
          borderWidth: 0,
          ...shadows.glowAccent,
        },
        labelColor: 'accentOnPrimary' as AppTextColor,
      };
    }

    if (variant === 'secondary') {
      return {
        containerStyle: {
          ...base,
          backgroundColor: colors.buttonSecondaryBg,
          borderWidth: 1.5,
          borderColor: colors.buttonSecondaryBorder,
          opacity: isDisabled ? 0.5 : 1,
        },
        labelColor: 'buttonSecondaryText' as AppTextColor,
      };
    }

    if (variant === 'ghost') {
      return {
        containerStyle: {
          ...base,
          backgroundColor: colors.surfaceElevated,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          opacity: isDisabled ? 0.5 : 1,
        },
        labelColor: 'textOnSheet' as AppTextColor,
      };
    }

    return {
      containerStyle: {
        ...base,
        backgroundColor: colors.errorBg,
        borderWidth: 1,
        borderColor: colors.error,
        opacity: isDisabled ? 0.5 : 1,
      },
      labelColor: 'error' as AppTextColor,
    };
  }, [tokens, size, variant, isDisabled]);

  const fontSize =
    size === 'sm' ? tokens.typography.fontSizeSM : tokens.typography.fontSizeMD;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const spinnerColor =
    variant === 'primary' && !isDisabled
      ? tokens.colors.accentOnPrimary
      : tokens.colors.accent;

  return (
    <Animated.View style={[fullWidth && styles.fullWidth, animatedStyle, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={() => {
          if (!isDisabled) {
            scale.value = withTiming(PRESS_SCALE, { duration: PRESS_DURATION_MS });
          }
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: PRESS_DURATION_MS });
        }}
        style={[styles.pressable, containerStyle]}>
        {loading ? (
          <ActivityIndicator color={spinnerColor} />
        ) : (
          <View style={styles.content}>
            {leftIcon}
            <AppText variant="body" color={labelColor} weight="bold" style={{ fontSize }}>
              {label}
            </AppText>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fullWidth: { width: '100%' },
  pressable: { alignItems: 'center', justifyContent: 'center' },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
