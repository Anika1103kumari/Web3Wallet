import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type GradientLayerProps = {
  height: number;
  startColor: string;
  endColor: string;
  horizontal?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** SVG gradient fill for headers and wallet cards. */
export function GradientLayer({
  height,
  startColor,
  endColor,
  horizontal = false,
  style,
}: GradientLayerProps) {
  return (
    <View style={[{ height, width: '100%' }, style]}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient
            id="layerGrad"
            x1="0%"
            y1="0%"
            x2={horizontal ? '100%' : '0%'}
            y2={horizontal ? '0%' : '100%'}>
            <Stop offset="0%" stopColor={startColor} />
            <Stop offset="100%" stopColor={endColor} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#layerGrad)" />
      </Svg>
    </View>
  );
}
