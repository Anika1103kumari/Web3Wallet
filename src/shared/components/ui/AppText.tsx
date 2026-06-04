import { useMemo, type PropsWithChildren } from 'react';
import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { APP_FONTS } from '@shared/theme/fonts';
import { DARK_COLORS } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

export type AppTextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'body'
  | 'bodySmall'
  | 'caption'
  | 'label';

export type AppTextColor = keyof typeof DARK_COLORS;

export type AppTextWeight =
  | 'regular'
  | 'medium'
  | 'semibold'
  | 'bold'
  | 'extrabold';

export type AppTextAlign = 'left' | 'center' | 'right';

export type AppTextProps = PropsWithChildren<
  TextProps & {
    variant: AppTextVariant;
    color?: AppTextColor;
    align?: AppTextAlign;
    weight?: AppTextWeight;
    mono?: boolean;
  }
>;

const weightMap: Record<AppTextWeight, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
};

const fontFamilyForWeight = (weight?: AppTextWeight, mono?: boolean): string | undefined => {
  if (mono) {
    return APP_FONTS.mono;
  }
  if (!weight || weight === 'regular') {
    return APP_FONTS.regular;
  }
  if (weight === 'medium' || weight === 'semibold') {
    return APP_FONTS.medium;
  }
  return APP_FONTS.bold;
};

export function AppText({
  children,
  variant,
  color = 'textOnSheet',
  align = 'left',
  weight,
  mono = false,
  style,
  ...rest
}: AppTextProps) {
  const { tokens } = useAppTheme();

  const textStyle = useMemo(() => {
    const { typography } = tokens;

    const variantDefaults: Record<AppTextVariant, TextStyle> = {
      h1: {
        fontSize: typography.fontSize4XL,
        fontWeight: typography.fontWeightExtrabold,
        letterSpacing: typography.letterSpacingTight,
        lineHeight: Math.round(typography.fontSize4XL * 1.1),
      },
      h2: {
        fontSize: typography.fontSize2XL,
        fontWeight: typography.fontWeightBold,
        letterSpacing: typography.letterSpacingTitle,
        lineHeight: Math.round(typography.fontSize2XL * 1.15),
      },
      h3: {
        fontSize: typography.fontSizeXL,
        fontWeight: typography.fontWeightSemibold,
        letterSpacing: typography.letterSpacingTitle,
        lineHeight: Math.round(typography.fontSizeXL * 1.2),
      },
      body: {
        fontSize: typography.fontSizeMD,
        fontWeight: typography.fontWeightRegular,
        lineHeight: Math.round(typography.fontSizeMD * 1.45),
      },
      bodySmall: {
        fontSize: typography.fontSizeSM,
        fontWeight: typography.fontWeightRegular,
        lineHeight: Math.round(typography.fontSizeSM * 1.4),
      },
      caption: {
        fontSize: typography.fontSizeXS,
        fontWeight: typography.fontWeightRegular,
        lineHeight: Math.round(typography.fontSizeXS * 1.35),
      },
      label: {
        fontSize: typography.fontSizeSM,
        fontWeight: typography.fontWeightSemibold,
        letterSpacing: Platform.OS === 'ios' ? 0.2 : 0.15,
        lineHeight: Math.round(typography.fontSizeSM * 1.35),
      },
    };

    return StyleSheet.create({
      text: {
        color: tokens.colors[color],
        textAlign: align,
        fontFamily: fontFamilyForWeight(weight, mono),
        ...variantDefaults[variant],
        ...(weight ? { fontWeight: weightMap[weight] } : {}),
      },
    });
  }, [tokens, color, align, variant, weight, mono]);

  return (
    <Text style={[textStyle.text, style]} {...rest}>
      {children}
    </Text>
  );
}
