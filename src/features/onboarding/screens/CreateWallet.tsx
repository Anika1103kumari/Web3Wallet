import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { generateMnemonic, walletFromMnemonic } from '@crypto/wallet';
import { savePrivateKeyForAccount } from '@services/keychain';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { createAccountId, useAccountsStore } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { radius, spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

const TIPS = [
  'Write the words down on paper — never store them in screenshots or cloud notes',
  'Keep the backup somewhere only you can access',
  'Anyone with these words can move your funds',
];

export function CreateWallet() {
  const { tokens } = useAppTheme();
  const setAddress = useWalletStore(state => state.setAddress);
  const setIsWalletCreated = useWalletStore(state => state.setIsWalletCreated);
  const unlock = useWalletStore(state => state.unlock);
  const addAccount = useAccountsStore(state => state.addAccount);
  const setActiveAccountId = useAccountsStore(state => state.setActiveAccountId);

  const [mnemonic] = useState(() => generateMnemonic());
  const [hasConfirmedBackup, setHasConfirmedBackup] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const words = useMemo(() => mnemonic.split(' '), [mnemonic]);

  const handleContinue = async () => {
    setIsSaving(true);
    try {
      const { address, privateKey } = walletFromMnemonic(mnemonic);
      const accountId = createAccountId('acc');
      await savePrivateKeyForAccount(accountId, privateKey);
      addAccount({
        id: accountId,
        address,
        type: 'mnemonic',
        createdAt: Date.now(),
        label: 'Wallet 1',
      });
      setActiveAccountId(accountId);
      setAddress(address);
      setIsWalletCreated(true);
      unlock();
    } catch {
      Alert.alert('Error', 'Could not create wallet. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FlowScreen
      title="Recovery phrase"
      subtitle="Write these 12 words down carefully"
      footer={
        <>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: hasConfirmedBackup }}
            onPress={() => setHasConfirmedBackup(prev => !prev)}
            style={styles.checkboxRow}>
            <View
              style={[
                styles.checkboxBox,
                {
                  borderColor: hasConfirmedBackup
                    ? tokens.colors.accent
                    : tokens.colors.cardBorder,
                  backgroundColor: hasConfirmedBackup
                    ? tokens.colors.accent
                    : 'transparent',
                },
              ]}>
              {hasConfirmedBackup ? (
                <AppText
                  variant="caption"
                  weight="bold"
                  style={{ color: tokens.colors.accentOnPrimary }}>
                  ✓
                </AppText>
              ) : null}
            </View>
            <AppText variant="bodySmall" color="textOnSheet" style={styles.checkboxLabel}>
              I saved my recovery phrase offline
            </AppText>
          </Pressable>
          <Button
            label="Continue"
            variant="primary"
            disabled={!hasConfirmedBackup}
            loading={isSaving}
            onPress={() => void handleContinue()}
          />
        </>
      }
      bottomSlot={
        <SurfaceCard style={styles.tipsCard}>
          <AppText variant="label" color="textOnSheet" weight="bold">
            Keep it secret
          </AppText>
          {TIPS.map((tip, i) => (
            <View key={tip} style={styles.stepRow}>
              <View
                style={[
                  styles.stepNum,
                  { backgroundColor: tokens.colors.accentGlow },
                ]}>
                <AppText variant="caption" color="accent" weight="bold">
                  {i + 1}
                </AppText>
              </View>
              <AppText
                variant="bodySmall"
                color="textSecondaryOnSheet"
                style={styles.stepText}>
                {tip}
              </AppText>
            </View>
          ))}
        </SurfaceCard>
      }>
      <Animated.View entering={FadeIn.duration(420)}>
        <SurfaceCard>
          <View
            style={[
              styles.warningBanner,
              { backgroundColor: tokens.colors.warningBg },
            ]}>
            <AppText variant="caption" color="warning" weight="semibold">
              Never share these words with anyone
            </AppText>
          </View>
          <View style={styles.grid}>
            {words.map((word, index) => (
              <View
                key={`${index}-${word}`}
                style={[
                  styles.wordCell,
                  {
                    backgroundColor: tokens.colors.surface,
                    borderColor: tokens.colors.cardBorder,
                  },
                ]}>
                <AppText variant="caption" color="textMutedOnSheet">
                  {index + 1}
                </AppText>
                <AppText variant="label" color="textOnSheet" weight="semibold">
                  {word}
                </AppText>
              </View>
            ))}
          </View>
        </SurfaceCard>
      </Animated.View>
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  warningBanner: {
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  wordCell: {
    width: '31%',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    gap: 2,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxLabel: {
    flex: 1,
  },
  tipsCard: {
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    paddingTop: 2,
  },
});
