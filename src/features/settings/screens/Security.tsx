import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { SettingsStackParamList } from '@app/navigation/types';
import { deleteAccountKey, deleteWallet } from '@services/keychain';
import { disconnectAllSessions } from '@services/walletConnect';
import { getChainConfig } from '@shared/chains/config';
import { SUPPORTED_NETWORKS } from '@shared/chains/types';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { useT } from '@shared/i18n';
import { useAccountsStore } from '@shared/stores/accountsStore';
import { useLocalTransactionsStore } from '@shared/stores/localTransactionsStore';
import { useTokensStore } from '@shared/stores/tokensStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type SecurityNavigation = NativeStackNavigationProp<
  SettingsStackParamList,
  'Security'
>;

export function Security() {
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
  const clearTokens = useTokensStore(state => state.clearTokens);
  const clearLocalTransactions = useLocalTransactionsStore(state => state.clearAll);
  const [isResetting, setIsResetting] = useState(false);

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
      await Promise.all(
        accounts.map(a =>
          deleteAccountKey(a.id).catch(() => {
            // ignore
          }),
        ),
      );
      await deleteWallet();
      try {
        await disconnectAllSessions();
      } catch {
        // WC may not be initialized — ignore.
      }
      clearWallet();
      clearAccounts();
      clearTokens();
      clearLocalTransactions();
      queryClient.clear();
    } catch {
      Alert.alert(t('common.error'), t('security.resetFailed'));
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <FlowScreen
      title={t('settings.security')}
      subtitle="Network, lock, and wallet reset"
      footer={
        <Button
          label={t('security.lockNow')}
          variant="primary"
          onPress={handleLockNow}
        />
      }>
      <AppText variant="caption" color="textMutedOnSheet" style={styles.sectionLabel}>
        {t('settings.network')}
      </AppText>
      <SurfaceCard style={styles.card}>
        <AppText variant="bodySmall" color="textSecondaryOnSheet">
          {t('security.networkHint')}
        </AppText>
        <View style={styles.networkGrid}>
          {SUPPORTED_NETWORKS.map(net => {
            const active = network === net;
            const label = getChainConfig(net).label;
            return (
              <Pressable
                key={net}
                accessibilityRole="button"
                onPress={() => switchNetwork(net)}
                style={[
                  styles.networkButton,
                  {
                    backgroundColor: active
                      ? tokens.colors.accentGlow
                      : tokens.colors.surface,
                    borderColor: active
                      ? tokens.colors.accent
                      : tokens.colors.cardBorder,
                  },
                ]}>
                <AppText
                  variant="caption"
                  color={active ? 'accent' : 'textSecondary'}
                  weight="semibold"
                  align="center">
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </SurfaceCard>

      <AppText variant="caption" color="textMutedOnSheet" style={styles.sectionLabel}>
        {t('security.accessTitle')}
      </AppText>
      <SurfaceCard style={styles.card}>
        <AppText variant="body" color="textOnSheet">
          {t('security.lockDescription')}
        </AppText>
      </SurfaceCard>

      <AppText variant="caption" color="textMutedOnSheet" style={styles.sectionLabel}>
        {t('security.dangerZone')}
      </AppText>
      <SurfaceCard style={styles.card}>
        <AppText variant="bodySmall" color="textSecondaryOnSheet">
          {t('security.resetDescription')}
        </AppText>
        <Button
          label={isResetting ? t('common.loading') : t('security.resetWallet')}
          variant="danger"
          onPress={handleResetWallet}
          disabled={isResetting}
          loading={isResetting}
        />
      </SurfaceCard>
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  card: {
    marginBottom: spacing.base,
  },
  networkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  networkButton: {
    minWidth: '30%',
    flexGrow: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
});
