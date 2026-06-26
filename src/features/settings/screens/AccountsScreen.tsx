import { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { SettingsStackParamList } from '@app/navigation/types';
import { deleteAccountKey } from '@services/keychain';
import { AppText } from '@shared/components/ui/AppText';
import { Button } from '@shared/components/ui/Button';
import { switchActiveAccount, useAccountsStore } from '@shared/stores/accountsStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type AccountsNavigation = NativeStackNavigationProp<SettingsStackParamList, 'Accounts'>;

function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function AccountsScreen() {
  const navigation = useNavigation<AccountsNavigation>();
  const { tokens } = useAppTheme();
  const accounts = useAccountsStore(state => state.accounts);
  const activeAccountId = useAccountsStore(state => state.activeAccountId);
  const removeAccount = useAccountsStore(state => state.removeAccount);

  const themed = useMemo(
    () =>
      StyleSheet.create({
        root: {
          backgroundColor: tokens.colors.screenBackground,
        },
        card: {
          backgroundColor: tokens.colors.surface,
          borderColor: tokens.colors.cardBorder,
        },
        row: {
          borderColor: tokens.colors.cardBorder,
        },
        activePill: {
          backgroundColor: tokens.colors.accentGlow,
          borderColor: tokens.colors.accent,
        },
      }),
    [tokens],
  );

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
    <ScrollView style={[styles.root, themed.root]} contentContainerStyle={styles.content}>
      <AppText variant="caption" color="textMuted" style={styles.hint}>
        Active wallet is used for balances, history, sending, and receiving.
      </AppText>

      <Button
        label="Import wallet"
        variant="secondary"
        onPress={() => navigation.navigate('ImportAccount')}
      />

      <View style={[styles.card, themed.card]}>
        {accounts.length === 0 ? (
          <AppText variant="body" color="textSecondaryOnSheet" style={styles.empty}>
            No wallets found.
          </AppText>
        ) : (
          accounts.map(account => {
            const isActive = account.id === activeAccountId;
            return (
              <Pressable
                key={account.id}
                accessibilityRole="button"
                onPress={() => switchActiveAccount(account.id)}
                style={({ pressed }) => [
                  styles.row,
                  themed.row,
                  pressed && styles.rowPressed,
                ]}>
                <View style={styles.rowLeft}>
                  <View
                    style={[
                      styles.activePill,
                      themed.activePill,
                      !isActive && styles.activePillInactive,
                    ]}>
                    <AppText
                      variant="caption"
                      weight="bold"
                      color={isActive ? 'accent' : 'textMuted'}>
                      {isActive ? 'ACTIVE' : '—'}
                    </AppText>
                  </View>
                  <View style={styles.rowText}>
                    <AppText variant="body" color="textOnSheet" weight="semibold">
                      {account.label ?? 'Wallet'}
                    </AppText>
                    <AppText variant="caption" color="textMutedOnSheet" mono>
                      {shortAddress(account.address)}
                    </AppText>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => confirmRemove(account.id)}
                  hitSlop={10}>
                  <AppText variant="body" color="error">
                    Remove
                  </AppText>
                </Pressable>
              </Pressable>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: spacing.md,
  },
  hint: {
    marginBottom: spacing.xs,
  },
  empty: {
    padding: 16,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowPressed: { opacity: 0.9 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowText: { gap: 2 },
  activePill: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  activePillInactive: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
});
