import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { SettingsStackParamList } from '@app/navigation/types';
import { deleteAccountKey, deleteWallet } from '@services/keychain';
import { getChainConfig } from '@shared/chains/config';
import { SUPPORTED_NETWORKS } from '@shared/chains/types';
import { AppText } from '@shared/components/ui/AppText';
import { Button } from '@shared/components/ui/Button';
import { useT } from '@shared/i18n';
import { useAccountsStore } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { useAppTheme } from '@shared/theme/useAppTheme';

type SecurityNavigation = NativeStackNavigationProp<
  SettingsStackParamList,
  'Security'
>;

export function SecurityScreen() {
  const navigation = useNavigation<SecurityNavigation>();
  const { t } = useT();
  const { tokens } = useAppTheme();
  const queryClient = useQueryClient();
  const network = useWalletStore(state => state.network);
  const switchNetwork = useWalletStore(state => state.switchNetwork);
  const lock = useWalletStore(state => state.lock);
  const clearWallet = useWalletStore(state => state.clearWallet);
  const accounts = useAccountsStore(state => state.accounts);
  const clearAccounts = useAccountsStore(state => state.clearAccounts);
  const [isResetting, setIsResetting] = useState(false);

  const themedStyles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: tokens.colors.surface,
          borderColor: tokens.colors.cardBorder,
          borderRadius: tokens.radius.lg,
          borderWidth: 1,
          padding: 16,
          marginBottom: 12,
        },
        networkButton: {
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: tokens.radius.md,
          alignItems: 'center',
          borderWidth: 1,
        },
        networkGrid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
        },
        networkActive: {
          backgroundColor: tokens.colors.accentGlow,
          borderColor: tokens.colors.accent,
        },
        networkInactive: {
          backgroundColor: tokens.colors.surfaceElevated,
          borderColor: tokens.colors.cardBorder,
        },
      }),
    [tokens],
  );

  const handleLockNow = () => {
    lock();
    navigation.goBack();
  };

  const handleResetWallet = () => {
    Alert.alert(t('security.resetTitle'), t('security.resetMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('security.resetConfirm'),
        style: 'destructive',
        onPress: () => void performReset(),
      },
    ]);
  };

  const performReset = async () => {
    setIsResetting(true);
    try {
      // Delete all per-account keys (best effort)
      await Promise.all(
        accounts.map(a =>
          deleteAccountKey(a.id).catch(() => {
            // ignore
          }),
        ),
      );
      await deleteWallet();
      clearWallet();
      clearAccounts();
      queryClient.clear();
    } catch {
      Alert.alert(t('common.error'), t('security.resetFailed'));
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: tokens.colors.screenBackground }]}
      contentContainerStyle={styles.content}>
      <AppText variant="caption" color="textMuted" style={styles.sectionLabel}>
        {t('settings.network')}
      </AppText>
      <View style={themedStyles.card}>
        <AppText variant="bodySmall" color="textSecondary" style={styles.hint}>
          {t('security.networkHint')}
        </AppText>
        <View style={[styles.networkRow, themedStyles.networkGrid]}>
          {SUPPORTED_NETWORKS.map(net => {
            const active = network === net;
            const label = getChainConfig(net).label;
            return (
              <Pressable
                key={net}
                accessibilityRole="button"
                onPress={() => switchNetwork(net)}
                style={[
                  themedStyles.networkButton,
                  active ? themedStyles.networkActive : themedStyles.networkInactive,
                ]}>
                <AppText
                  variant="caption"
                  color={active ? 'accent' : 'textSecondary'}
                  weight="semibold">
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <AppText variant="caption" color="textMuted" style={styles.sectionLabel}>
        {t('security.accessTitle')}
      </AppText>
      <View style={themedStyles.card}>
        <AppText variant="body" color="textOnSheet">
          {t('security.lockDescription')}
        </AppText>
        <Button
          label={t('security.lockNow')}
          variant="secondary"
          onPress={handleLockNow}
          style={styles.buttonSpacing}
        />
      </View>

      <AppText variant="caption" color="textMuted" style={styles.sectionLabel}>
        {t('security.dangerZone')}
      </AppText>
      <View style={themedStyles.card}>
        <AppText variant="bodySmall" color="textSecondary">
          {t('security.resetDescription')}
        </AppText>
        <Button
          label={isResetting ? t('common.loading') : t('security.resetWallet')}
          variant="secondary"
          onPress={handleResetWallet}
          disabled={isResetting}
          style={styles.buttonSpacing}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionLabel: {
    marginBottom: 8,
    marginTop: 8,
  },
  hint: {
    marginBottom: 12,
  },
  networkRow: {
    flexDirection: 'row',
    gap: 10,
  },
  buttonSpacing: {
    marginTop: 16,
  },
});
