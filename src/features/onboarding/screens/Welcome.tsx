import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { OnboardingStackParamList } from '@app/navigation/types';
import { AppText, Button } from '@shared/components/ui';
import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type WelcomeNavigation = NativeStackNavigationProp<
  OnboardingStackParamList,
  'Welcome'
>;

const MOUNT_ANIMATION_MS = 800;

export function Welcome() {
  const navigation = useNavigation<WelcomeNavigation>();
  const { tokens } = useAppTheme();
  const circleScale = useSharedValue(1);

  useEffect(() => {
    circleScale.value = withRepeat(
      withTiming(1.06, { duration: 2400 }),
      -1,
      true,
    );
  }, [circleScale]);

  const animatedCircleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: circleScale.value }],
  }));

  return (
    <SafeInsetsView
      style={[styles.root, { backgroundColor: tokens.colors.flowCanvas }]}
      edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.heroSection}>
          <Animated.View
            style={[
              styles.gradientCircle,
              { backgroundColor: tokens.colors.accentGlow },
              animatedCircleStyle,
            ]}
          />
          <Animated.View
            entering={FadeIn.duration(MOUNT_ANIMATION_MS)}
            style={styles.logoContent}>
            <Animated.Text
              entering={ZoomIn.duration(MOUNT_ANIMATION_MS)}
              style={[
                styles.logoGlyph,
                { color: tokens.colors.accent },
                tokens.shadows.glow,
              ]}>
              ⬡
            </Animated.Text>
          </Animated.View>
        </View>

        <Animated.View
          entering={FadeIn.duration(MOUNT_ANIMATION_MS).delay(120)}
          style={styles.copySection}>
          <AppText variant="h1" color="textOnSheet" weight="bold" align="center">
            Web3 Wallet
          </AppText>
          <AppText
            variant="body"
            color="textSecondaryOnSheet"
            align="center"
            style={styles.subtitle}>
            Your keys. Your crypto.{'\n'}Your freedom.
          </AppText>
        </Animated.View>

        <Animated.View
          entering={FadeIn.duration(MOUNT_ANIMATION_MS).delay(240)}
          style={styles.bottomSection}>
          <Button
            label="Create new wallet"
            variant="primary"
            onPress={() => navigation.navigate('CreateWallet')}
          />
          <Button
            label="Import existing wallet"
            variant="secondary"
            onPress={() => navigation.navigate('ImportWallet')}
          />
        </Animated.View>
      </View>
    </SafeInsetsView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
  },
  heroSection: {
    height: '40%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradientCircle: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  logoContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoGlyph: {
    fontSize: 72,
    lineHeight: 80,
    textAlign: 'center',
  },
  copySection: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    gap: spacing.md,
  },
  subtitle: {
    lineHeight: 26,
  },
  bottomSection: {
    marginTop: 'auto',
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
});
