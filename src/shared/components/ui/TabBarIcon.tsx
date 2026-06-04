import Svg, { Path, Rect } from 'react-native-svg';

export type TabIconName = 'home' | 'card' | 'settings' | 'menu';

type TabBarIconProps = {
  name: TabIconName;
  focused: boolean;
  activeColor: string;
  inactiveColor: string;
  size?: number;
};

export function TabBarIcon({
  name,
  focused,
  activeColor,
  inactiveColor,
  size = 24,
}: TabBarIconProps) {
  const color = focused ? activeColor : inactiveColor;
  const stroke = focused ? 2.2 : 1.8;

  if (name === 'home') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z"
          stroke={color}
          strokeWidth={stroke}
          strokeLinejoin="round"
          fill={focused ? color : 'none'}
          fillOpacity={focused ? 0.15 : 0}
        />
      </Svg>
    );
  }

  if (name === 'card') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x={3} y={6} width={18} height={12} rx={2} stroke={color} strokeWidth={stroke} />
        <Path d="M3 10h18" stroke={color} strokeWidth={stroke} />
      </Svg>
    );
  }

  if (name === 'menu') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path d="M5 7h14M5 12h14M5 17h14" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4z"
        stroke={color}
        strokeWidth={stroke}
      />
      <Path
        d="M19.4 15a7.9 7.9 0 00.1-6l1.5-1.2a1 1 0 00.2-1.3l-1.4-2.4a1 1 0 00-1.2-.4l-1.8.7a8 8 0 00-5.2-3L11.5 1h-3L9.4 2.4a8 8 0 00-5.2 3L2.4 4.7a1 1 0 00-1.2.4L.8 7.5a1 1 0 00.2 1.3L2.5 10a7.9 7.9 0 000 6l-1.5 1.2a1 1 0 00-.2 1.3l1.4 2.4a1 1 0 001.2.4l1.8-.7a8 8 0 005.2 3l.1 1.4h3l.1-1.4a8 8 0 005.2-3l1.8.7a1 1 0 001.2-.4l1.4-2.4a1 1 0 00-.2-1.3L19.4 15z"
        stroke={color}
        strokeWidth={stroke}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
