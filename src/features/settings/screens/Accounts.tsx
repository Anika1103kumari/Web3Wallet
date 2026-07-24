import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { SettingsStackParamList } from '@app/navigation/types';
import { deleteAccountKey } from '@services/keychain';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { switchActiveAccount, useAccountsStore } from '@shared/stores/accountsStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type AccountsNavigation = NativeStackNavigationProp<SettingsStackParamList, 'Accounts'>;

function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function Accounts() {
  const navigation = useNavigation<AccountsNavigation>();
  const { tokens } = useAppTheme();
  const accounts = useAccountsStore(state => state.accounts);
  const activeAccountId = useAccountsStore(state => state.activeAccountId);
  const removeAccount = useAccountsStore(state => state.removeAccount);

  const confirmRemove = (accountId: string) => {
    Alert.alert(
      'Remove wallet',
      'This removes the wallet from this device. Make sure you have a backup.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => void performRemove(accountId),
        },
      ],
    );
  };

  const performRemove = async (accountId: string) => {
    try {
      await deleteAccountKey(accountId);
    } catch {
      // If key is already missing, still remove metadata.
    } finally {
      removeAccount(accountId);
    }
  };

  return (
    <FlowScreen
      title="Accounts"
      subtitle="Switch or manage wallets on this device"
      footer={
        <Button
          label="Import wallet"
          variant="primary"
          onPress={() => navigation.navigate('ImportAccount')}
        />
      }
      bottomSlot={
        <AppText variant="caption" color="textMutedOnSheet" align="center">
          The active wallet is used for balances, history, send, and receive.
        </AppText>
      }>
      <SurfaceCard style={styles.listCard}>
        {accounts.length === 0 ? (
          <AppText variant="body" color="textSecondaryOnSheet" align="center">
            No wallets found.
          </AppText>
        ) : (
          accounts.map((account, index) => {
            const isActive = account.id === activeAccountId;
            return (
              <View key={account.id}>
                {index > 0 ? (
                  <View
                    style={[
                      styles.divider,
                      { backgroundColor: tokens.colors.cardBorder },
                    ]}
                  />
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => switchActiveAccount(account.id)}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.rowPressed,
                  ]}>
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor: isActive
                          ? tokens.colors.accentGlow
                          : tokens.colors.surface,
                        borderColor: isActive
                          ? tokens.colors.accent
                          : tokens.colors.cardBorder,
                      },
                    ]}>
                    <AppText
                      variant="label"
                      weight="bold"
                      color={isActive ? 'accent' : 'textMuted'}>
                      {(account.label ?? 'W').slice(0, 1).toUpperCase()}
                    </AppText>
                  </View>
                  <View style={styles.rowBody}>
                    <View style={styles.titleRow}>
                      <AppText variant="body" color="textOnSheet" weight="semibold">
                        {account.label ?? 'Wallet'}
                      </AppText>
                      {isActive ? (
                        <View
                          style={[
                            styles.activePill,
                            { backgroundColor: tokens.colors.accentGlow },
                          ]}>
                          <AppText variant="caption" color="accent" weight="bold">
                            Active
                          </AppText>
                        </View>
                      ) : null}
                    </View>
                    <AppText variant="caption" color="textMutedOnSheet" mono>
                      {shortAddress(account.address)}
                    </AppText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => confirmRemove(account.id)}
                    hitSlop={10}
                    style={styles.removeBtn}>
                    <AppText variant="caption" color="error" weight="semibold">
                      Remove
                    </AppText>
                  </Pressable>
                </Pressable>
              </View>
            );
          })
        )}
      </SurfaceCard>
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  listCard: {
    gap: 0,
    paddingVertical: spacing.sm,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 64,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowPressed: {
    opacity: 0.88,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  activePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  removeBtn: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
});
