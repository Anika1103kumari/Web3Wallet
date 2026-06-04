import type { PropsWithChildren, ReactNode } from 'react';
import { useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@shared/components/ui/AppText';
import { BackButton } from '@shared/components/ui/BackButton';
import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';
import { radius, spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type FlowScreenProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  bottomSlot?: ReactNode;
}>;

/** Inner flows: neutral canvas, clear header, scroll body, pinned footer. */
export function FlowScreen({
  title,
  subtitle,
  headerExtra,
  footer,
  bottomSlot,
  children,
}: FlowScreenProps) {
  const navigation = useNavigation();
  const { tokens, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const canvas = tokens.colors.flowCanvas;

  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor(canvas);
      }
    }, [isDark, canvas]),
  );

  return (
    <SafeInsetsView
      edges={['top', 'left', 'right']}
      style={[styles.root, { backgroundColor: canvas }]}>
      <View style={[styles.header, { borderBottomColor: tokens.colors.cardBorder }]}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.headerCenter}>
          <AppText variant="h2" color="textOnSheet" weight="bold">
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="bodySmall" color="textMutedOnSheet">
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {headerExtra ? <View style={styles.headerExtra}>{headerExtra}</View> : null}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: footer ? spacing.lg : insets.bottom + spacing.xl },
          ]}>
          {children}
          {bottomSlot ? <View style={styles.bottomSlot}>{bottomSlot}</View> : null}
        </ScrollView>

        {footer ? (
          <View
            style={[
              styles.footer,
              {
                paddingBottom: insets.bottom + spacing.base,
                backgroundColor: canvas,
                borderTopColor: tokens.colors.cardBorder,
              },
              tokens.shadows.cardSoft,
            ]}>
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeInsetsView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.base,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCenter: {
    flex: 1,
    gap: 4,
  },
  headerExtra: {
    alignItems: 'flex-end',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    flexGrow: 1,
  },
  bottomSlot: {
    marginTop: 'auto' as const,
    paddingTop: spacing.xl,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
});
