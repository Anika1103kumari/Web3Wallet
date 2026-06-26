import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';

import { ensureAccountMetadataForLegacyKey } from '@app/bootstrap/migrateLegacyWalletToAccounts';
import {
  getPrivateKey,
  getPrivateKeyForAccount,
  savePrivateKeyForAccount,
} from '@services/keychain';
import { AppText } from '@shared/components/ui/AppText';
import { Button } from '@shared/components/ui/Button';
import { useT } from '@shared/i18n';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { useAppTheme } from '@shared/theme/useAppTheme';

/**
 * Full-screen lock shown when isLocked is true.
 * Unlock = read private key from Keychain (triggers system biometric prompt).
 */
export function LockScreen() {
  const { t } = useT();
  const { tokens } = useAppTheme();
  const unlock = useWalletStore(state => state.unlock);
  const activeAccount = useActiveAccount();
  const [isUnlocking, setIsUnlocking] = useState(false);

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
      style={[styles.root, { backgroundColor: tokens.colors.background }]}
      edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.content}>
        <AppText variant="h1" color="textPrimary" align="center">
          🔒
        </AppText>
        <AppText variant="h2" color="textPrimary" align="center" style={styles.title}>
          {t('lock.title')}
        </AppText>
        <AppText variant="body" color="textSecondary" align="center">
          {t('lock.subtitle')}
        </AppText>
        {shortAddress ? (
          <AppText variant="caption" color="textMuted" align="center" style={styles.address}>
            {shortAddress}
          </AppText>
        ) : null}

        <Button
          label={isUnlocking ? t('common.loading') : t('lock.unlock')}
          variant="primary"
          onPress={() => void handleUnlock()}
          disabled={isUnlocking}
          style={styles.button}
        />

        <Pressable onPress={() => void handleUnlock()} accessibilityRole="button">
          <AppText variant="caption" color="accent" align="center">
            {t('lock.useBiometrics')}
          </AppText>
        </Pressable>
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
    paddingHorizontal: 32,
    gap: 12,
  },
  title: {
    marginTop: 8,
  },
  address: {
    marginTop: 4,
    marginBottom: 16,
  },
  button: {
    marginTop: 24,
  },
});
