import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import type { PricePoint } from '@shared/api/prices';
import { useAppTheme } from '@shared/theme/useAppTheme';

type PriceChartProps = {
  points: PricePoint[];
  height?: number;
  /** When true, stroke uses success/error from first→last delta. */
  colorByTrend?: boolean;
};

/**
 * Lightweight SVG line chart for historical prices (no extra chart library).
 */
export function PriceChart({
  points,
  height = 140,
  colorByTrend = true,
}: PriceChartProps) {
  const { tokens } = useAppTheme();

  const geometry = useMemo(() => {
    if (points.length < 2) {
      return null;
    }

    const width = 100;
    const padY = 8;
    const values = points.map(p => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const coords = points.map((point, index) => {
      const x = (index / (points.length - 1)) * width;
      const y =
        padY + (1 - (point.value - min) / range) * (100 - padY * 2);
      return { x, y };
    });

    const line = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(' ');

    const area =
      `${line} L ${width} 100 L 0 100 Z`;

    const up = points[points.length - 1].value >= points[0].value;
    return { line, area, up, last: coords[coords.length - 1] };
  }, [points]);

  if (!geometry) {
    return <View style={{ height }} />;
  }

  const stroke = colorByTrend
    ? geometry.up
      ? tokens.colors.success
      : tokens.colors.error
    : tokens.colors.accent;

  return (
    <View style={[styles.wrap, { height }]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={stroke} stopOpacity={0.28} />
            <Stop offset="100%" stopColor={stroke} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={geometry.area} fill="url(#priceFill)" />
        <Path
          d={geometry.line}
          stroke={stroke}
          strokeWidth={1.6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        <Circle
          cx={geometry.last.x}
          cy={geometry.last.y}
          r={1.8}
          fill={stroke}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    overflow: 'hidden',
  },
});
