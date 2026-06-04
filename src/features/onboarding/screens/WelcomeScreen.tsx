import { useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { OnboardingStackParamList } from '@app/navigation/types';
import { useAppTheme } from '@shared/theme/useAppTheme';

type WelcomeNavigation = NativeStackNavigationProp<
  OnboardingStackParamList,
  'Welcome'
>;

const MOUNT_ANIMATION_MS = 800;

export function WelcomeScreen() {
  const navigation = useNavigation<WelcomeNavigation>();
  const { tokens } = useAppTheme();

  const themedStyles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          backgroundColor: tokens.colors.background,
        },
        container: {
          backgroundColor: tokens.colors.background,
          paddingHorizontal: tokens.spacing.xl,
        },
        bottomSectionPosition: {
          left: tokens.spacing.xl,
          right: tokens.spacing.xl,
        },
        heroSection: {
          backgroundColor: tokens.colors.background,
        },
        gradientCircle: {
          backgroundColor: tokens.colors.accentGlow,
        },
        logoGlyph: {
          color: tokens.colors.accent,
          ...tokens.shadows.glow,
        },
        title: {
          color: tokens.colors.textPrimary,
          fontSize: tokens.typography.fontSize4XL,
          fontWeight: tokens.typography.fontWeightExtrabold,
        },
        subtitle: {
          color: tokens.colors.textSecondary,
          fontSize: tokens.typography.fontSizeLG,
        },
        bottomSection: {
          backgroundColor: tokens.colors.background,
          paddingBottom: tokens.spacing.xxxl,
          gap: tokens.spacing.md,
        },
        primaryButton: {
          backgroundColor: tokens.colors.accent,
          borderRadius: tokens.radius.full,
          borderWidth: 0,
        },
        primaryButtonLabel: {
          color: tokens.colors.headerText,
          fontSize: tokens.typography.fontSizeMD,
          fontWeight: tokens.typography.fontWeightBold,
        },
        secondaryButton: {
          backgroundColor: 'transparent',
          borderColor: tokens.colors.cardBorder,
          borderRadius: tokens.radius.full,
          borderWidth: 1,
        },
        secondaryButtonLabel: {
          color: tokens.colors.textSecondary,
          fontSize: tokens.typography.fontSizeMD,
        },
      }),
    [tokens],
  );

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
    <SafeInsetsView style={[styles.root, themedStyles.root]} edges={['top', 'left', 'right']}>
      <View style={[styles.container, themedStyles.container]}>
        <View style={[styles.heroSection, themedStyles.heroSection]}>
          <Animated.View
            style={[styles.gradientCircle, themedStyles.gradientCircle, animatedCircleStyle]}
          />
          <Animated.View
            entering={FadeIn.duration(MOUNT_ANIMATION_MS)}
            style={styles.logoContent}>
            <Animated.Text
              entering={ZoomIn.duration(MOUNT_ANIMATION_MS)}
              style={[styles.logoGlyph, themedStyles.logoGlyph]}>
              ⬡
            </Animated.Text>
          </Animated.View>
        </View>

        <Animated.View
          entering={FadeIn.duration(MOUNT_ANIMATION_MS).delay(120)}
          style={styles.copySection}>
          <Text style={[styles.title, themedStyles.title]}>Web3 Wallet</Text>
          <Text style={[styles.subtitle, themedStyles.subtitle]}>
            Your keys. Your crypto.{'\n'}Your freedom.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeIn.duration(MOUNT_ANIMATION_MS).delay(240)}
          style={[
            styles.bottomSection,
            themedStyles.bottomSection,
            themedStyles.bottomSectionPosition,
          ]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create New Wallet"
            onPress={() => navigation.navigate('CreateWallet')}
            style={({ pressed }) => [
              styles.button,
              themedStyles.primaryButton,
              pressed && styles.buttonPressed,
            ]}>
            <Text style={[styles.buttonLabel, themedStyles.primaryButtonLabel]}>
              Create New Wallet
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Import Existing Wallet"
            onPress={() => navigation.navigate('ImportWallet')}
            style={({ pressed }) => [
              styles.button,
              themedStyles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}>
            <Text style={[styles.buttonLabel, themedStyles.secondaryButtonLabel]}>
              Import Existing Wallet
            </Text>
          </Pressable>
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
    paddingHorizontal: 8,
    marginTop: 8,
  },
  title: {
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 26,
  },
  bottomSection: {
    position: 'absolute',
    bottom: 0,
  },
  button: {
    width: '100%',
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    textAlign: 'center',
  },
  buttonPressed: {
    opacity: 0.88,
  },
});
