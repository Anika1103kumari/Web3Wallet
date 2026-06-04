import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';
import { useAppTheme } from '@shared/theme/useAppTheme';
import { spacing } from '@shared/theme/tokens';

type ScreenProps = PropsWithChildren<{
  style?: ViewStyle;
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
}>;

/** Full-screen wrapper with safe areas and horizontal padding. */
export function Screen({ children, style, edges }: ScreenProps) {
  const { tokens } = useAppTheme();

  return (
    <SafeInsetsView
      edges={edges ?? ['top', 'left', 'right']}
      style={[styles.flex, { backgroundColor: tokens.colors.screenBackground }]}>
      <View
        style={[
          styles.content,
          { backgroundColor: tokens.colors.screenBackground },
          style,
        ]}>
        {children}
      </View>
    </SafeInsetsView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
});
