import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { generateMnemonic, walletFromMnemonic } from '@crypto/wallet';
import { savePrivateKeyForAccount } from '@services/keychain';
import { AppText, Button, Screen } from '@shared/components/ui';
import { createAccountId, useAccountsStore } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { radii, spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

export function CreateWalletScreen() {
  const { colors } = useAppTheme();
  const setAddress = useWalletStore(state => state.setAddress);
  const setIsWalletCreated = useWalletStore(state => state.setIsWalletCreated);
  const unlock = useWalletStore(state => state.unlock);
  const addAccount = useAccountsStore(state => state.addAccount);
  const setActiveAccountId = useAccountsStore(state => state.setActiveAccountId);

  const [mnemonic] = useState(() => generateMnemonic());
  const [hasConfirmedBackup, setHasConfirmedBackup] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const words = mnemonic.split(' ');

  const themedStyles = useMemo(
    () =>
      StyleSheet.create({
        gridCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        wordCell: {
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
        checkboxBox: {
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
        checkboxBoxChecked: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
      }),
    [colors],
  );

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
    <Screen>
      <Animated.View entering={FadeIn.duration(500)} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <AppText variant="h2" style={styles.heading}>
            Your recovery phrase
          </AppText>
          <AppText variant="caption" color="textSecondary" style={styles.warning}>
            Never share these words. Store them offline.
          </AppText>

          <View style={[styles.gridCard, themedStyles.gridCard]}>
            <View style={styles.grid}>
              {words.map((word, index) => (
                <View
                  key={`${index}-${word}`}
                  style={[styles.wordCell, themedStyles.wordCell]}>
                  <AppText variant="caption" color="textMuted" style={styles.wordIndex}>
                    {index + 1}
                  </AppText>
                  <AppText variant="label">{word}</AppText>
                </View>
              ))}
            </View>
          </View>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: hasConfirmedBackup }}
            onPress={() => setHasConfirmedBackup(prev => !prev)}
            style={styles.checkboxRow}>
            <View
              style={[
                styles.checkboxBox,
                themedStyles.checkboxBox,
                hasConfirmedBackup && themedStyles.checkboxBoxChecked,
              ]}>
              {hasConfirmedBackup ? (
                <AppText variant="label" style={styles.checkmark}>
                  ✓
                </AppText>
              ) : null}
            </View>
            <AppText variant="body" style={styles.checkboxLabel}>
              I have written down my recovery phrase
            </AppText>
          </Pressable>
        </ScrollView>

        <Button
          label="Continue"
          variant="primary"
          disabled={!hasConfirmedBackup}
          loading={isSaving}
          onPress={() => void handleContinue()}
          style={styles.continueButton}
        />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.md,
  },
  heading: {
    marginBottom: spacing.xs,
  },
  warning: {
    marginBottom: spacing.md,
  },
  gridCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  wordCell: {
    width: '31%',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.sm,
    padding: spacing.sm,
  },
  wordIndex: {
    marginBottom: spacing.xs,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  checkboxLabel: {
    flex: 1,
  },
  continueButton: {
    marginTop: spacing.sm,
  },
});
