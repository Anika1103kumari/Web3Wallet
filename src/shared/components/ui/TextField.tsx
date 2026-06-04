import { useMemo, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@shared/components/ui/AppText';
import { APP_FONTS } from '@shared/theme/fonts';
import { radius, spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type TextFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  valid?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  rightSlot?: React.ReactNode;
};

export function TextField({
  label,
  hint,
  error,
  valid,
  containerStyle,
  rightSlot,
  style,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const { tokens } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = useMemo(() => {
    if (error) {
      return tokens.colors.error;
    }
    if (valid) {
      return tokens.colors.success;
    }
    if (focused) {
      return tokens.colors.inputBorderFocus;
    }
    return tokens.colors.inputBorder;
  }, [error, valid, focused, tokens.colors]);

  return (
    <View style={[styles.wrap, containerStyle]}>
      <AppText variant="label" color="textSecondaryOnSheet" style={styles.label}>
        {label}
      </AppText>
      <View style={styles.inputRow}>
        <TextInput
          placeholderTextColor={tokens.colors.inputPlaceholder}
          {...inputProps}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              backgroundColor: tokens.colors.inputBg,
              borderColor,
              color: tokens.colors.inputText,
              fontFamily: APP_FONTS.regular,
            },
            style,
          ]}
        />
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>
      {error ? (
        <AppText variant="caption" color="error" style={styles.hint}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color="textMutedOnSheet" style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.base,
  },
  label: {
    marginBottom: spacing.sm,
  },
  inputRow: {
    position: 'relative',
  },
  input: {
    borderWidth: 1.5,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.base,
    paddingVertical: 14,
    fontSize: 16,
    lineHeight: 22,
    paddingRight: 44,
  },
  rightSlot: {
    position: 'absolute',
    right: spacing.base,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  hint: {
    marginTop: spacing.xs,
  },
});
