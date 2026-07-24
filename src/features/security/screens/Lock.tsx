import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { ensureAccountMetadataForLegacyKey } from '@app/bootstrap/migrateLegacyWalletToAccounts';
import {
  getPrivateKey,
  getPrivateKeyForAccount,
  savePrivateKeyForAccount,
} from '@services/keychain';
import { AppText, Button, SurfaceCard } from '@shared/components/ui';
import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';
import { useT } from '@shared/i18n';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

/**
 * Full-screen lock shown when isLocked is true.
 * Unlock = read private key from Keychain (triggers system biometric prompt).
 */
export function Lock() {
  const { t } = useT();
  const { tokens } = useAppTheme();
  const unlock = useWalletStore(state => state.unlock);
  const activeAccount = useActiveAccount();
  const [isUnlocking, setIsUnlocking] = useState(false);
  const circleScale = useSharedValue(1);

  useEffect(() => {
    circleScale.value = withRepeat(
      withTiming(1.05, { duration: 2200 }),
      -1,
      true,
    );
  }, [circleScale]);

  const animatedCircleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: circleScale.value }],
  }));

  const shortAddress = activeAccount?.address
    ? `${activeAccount.address.slice(0, 6)}…${activeAccount.address.slice(-4)}`
    : '';

  const handleUnlock = useCallback(async () => {
    setIsUnlocking(true);
    try {
      let privateKey: string | null = null;

      if (activeAccount?.id) {
        privateKey = await getPrivateKeyForAccount(activeAccount.id);
      }

      if (!privateKey) {
        privateKey = await getPrivateKey();
        if (privateKey) {
          const accountId = ensureAccountMetadataForLegacyKey(privateKey);
          await savePrivateKeyForAccount(accountId, privateKey);
        }
      }

      if (!privateKey) {
        Alert.alert(t('lock.errorTitle'), t('lock.noWallet'));
        return;
      }
      unlock();
    } catch {
      Alert.alert(t('lock.errorTitle'), t('lock.unlockFailed'));
    } finally {
      setIsUnlocking(false);
    }
  }, [activeAccount, t, unlock]);

  return (
    <SafeInsetsView
      style={[styles.root, { backgroundColor: tokens.colors.flowCanvas }]}
      edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.content}>
        <Animated.View entering={FadeIn.duration(500)} style={styles.hero}>
          <Animated.View
            style={[
              styles.glow,
              { backgroundColor: tokens.colors.accentGlow },
              animatedCircleStyle,
            ]}
          />
          <View
            style={[
              styles.lockBadge,
              {
                backgroundColor: tokens.colors.surfaceElevated,
                borderColor: tokens.colors.cardBorder,
              },
              tokens.shadows.cardSoft,
            ]}>
            <AppText variant="h1" color="accent" weight="bold">
              ⬡
            </AppText>
          </View>
        </Animated.View>

        <Animated.View entering={FadeIn.duration(500).delay(80)} style={styles.copy}>
          <AppText variant="h2" color="textOnSheet" weight="bold" align="center">
            {t('lock.title')}
          </AppText>
          <AppText variant="body" color="textSecondaryOnSheet" align="center">
            {t('lock.subtitle')}
          </AppText>
        </Animated.View>

        {shortAddress ? (
          <SurfaceCard style={styles.addressCard}>
            <AppText variant="caption" color="textMutedOnSheet" align="center">
              Active wallet
            </AppText>
            <AppText
              variant="body"
              color="textOnSheet"
              weight="semibold"
              align="center"
              mono>
              {shortAddress}
            </AppText>
          </SurfaceCard>
        ) : null}

        <View style={styles.actions}>
          <Button
            label={isUnlocking ? t('common.loading') : t('lock.unlock')}
            variant="primary"
            onPress={() => void handleUnlock()}
            disabled={isUnlocking}
            loading={isUnlocking}
          />
          <Pressable
            onPress={() => void handleUnlock()}
            accessibilityRole="button"
            hitSlop={8}>
            <AppText variant="caption" color="accent" align="center" weight="semibold">
              {t('lock.useBiometrics')}
            </AppText>
          </Pressable>
        </View>
      </View>
    </SafeInsetsView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 160,
    marginBottom: spacing.sm,
  },
  glow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  lockBadge: {
    width: 88,
    height: 88,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    gap: spacing.sm,
  },
  addressCard: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
});
