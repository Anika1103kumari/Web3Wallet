import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useAppTheme } from '@shared/theme/useAppTheme';

type HeroBackdropProps = {
  height: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Header atmosphere only — fades into neutral canvas (dark) or soft lime (light).
 * Avoids a flat green screen; forest/lime stay on the wallet card.
 */
export function HeroBackdrop({ height, style }: HeroBackdropProps) {
  const { tokens, isDark } = useAppTheme();

  return (
    <View style={[{ height, width: '100%' }, style]}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="heroLinear" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={tokens.colors.headerGradientStart} />
            <Stop offset="55%" stopColor={tokens.colors.headerGradientEnd} />
            <Stop offset="100%" stopColor={tokens.colors.screenBackground} />
          </LinearGradient>
          {isDark ? (
            <RadialGradient id="heroRadial" cx="50%" cy="8%" rx="65%" ry="42%">
              <Stop offset="0%" stopColor={tokens.colors.heroGlow} />
              <Stop offset="70%" stopColor="transparent" />
            </RadialGradient>
          ) : null}
        </Defs>
        <Rect width="100%" height="100%" fill="url(#heroLinear)" />
        {isDark ? <Rect width="100%" height="100%" fill="url(#heroRadial)" /> : null}
      </Svg>
    </View>
  );
}
