import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useAppTheme } from '@shared/theme/useAppTheme';
import { radius } from '@shared/theme/tokens';

type BackButtonProps = {
  onPress: () => void;
};

export function BackButton({ onPress }: BackButtonProps) {
  const { tokens } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={onPress}
      style={[
        styles.btn,
        {
          backgroundColor: tokens.colors.headerActionBg,
          borderColor: tokens.colors.headerActionBorder,
        },
      ]}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
          d="M14 6l-6 6 6 6"
          stroke={tokens.colors.textOnSheet}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
