import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';

import { useTransactions } from '@features/wallet/hooks/useTransactions';
import { AppText } from '@shared/components/ui/AppText';
import { getChainConfig, getExplorerTxLink } from '@shared/chains/config';
import type { WalletTransaction } from '@shared/api/transactionHistory';
import { useT } from '@shared/i18n';
import { useWalletStore } from '@shared/stores/walletStore';
import { useAppTheme } from '@shared/theme/useAppTheme';

function shortAddress(value: string): string {
  if (value.length < 12) {
    return value;
  }
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function formatAmount(amountEth: string): string {
  const value = Number.parseFloat(amountEth);
  if (Number.isNaN(value)) {
    return '0';
  }
  return value.toFixed(4);
}

type TxRowProps = {
  tx: WalletTransaction;
  onPress: () => void;
};

function TransactionRow({ tx, onPress }: TxRowProps) {
  const { t } = useT();
  const { tokens } = useAppTheme();
  const isIncoming = tx.direction === 'in';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: tokens.colors.cardBorder },
        pressed && styles.rowPressed,
      ]}>
      <View
        style={[
          styles.logoCircle,
          {
            backgroundColor: isIncoming
              ? tokens.colors.successBg
              : tokens.colors.accentGlow,
          },
        ]}>
        <AppText variant="label" weight="bold" color={isIncoming ? 'success' : 'accent'}>
          {isIncoming ? '↓' : '↑'}
        </AppText>
      </View>
      <View style={styles.rowMiddle}>
        <AppText
          variant="body"
          weight="semibold"
          style={{ color: tokens.colors.textOnSheet }}>
          {isIncoming ? t('home.txReceived') : t('home.txSent')}
        </AppText>
        <AppText
          variant="caption"
          style={{ color: tokens.colors.textMutedOnSheet }}
          numberOfLines={1}>
          {shortAddress(tx.counterparty)}
        </AppText>
      </View>
      <View style={styles.rowRight}>
        <AppText
          variant="body"
          weight="bold"
          style={{ color: tokens.colors.textOnSheet }}>
          {isIncoming ? '+' : '-'}
          {formatAmount(tx.amountEth)}
        </AppText>
        <AppText variant="caption" style={{ color: tokens.colors.textMutedOnSheet }}>
          {nativeSymbol}
        </AppText>
      </View>
    </Pressable>
  );
}

export function RecentTransactions() {
  const { t } = useT();
  const { tokens } = useAppTheme();
  const network = useWalletStore(state => state.network);
  const nativeSymbol = getChainConfig(network).nativeSymbol;
  const { data: transactions = [], isLoading, isError, refetch } = useTransactions();

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <AppText
          variant="body"
          weight="bold"
          style={{ color: tokens.colors.textOnSheet }}>
          {t('home.transactions')}
        </AppText>
        <Pressable accessibilityRole="button" onPress={() => void refetch()}>
          <AppText variant="caption" color="accent" weight="semibold">
            {t('home.seeAll')}
          </AppText>
        </Pressable>
      </View>

      {isLoading ? (
        <ActivityIndicator color={tokens.colors.accent} style={styles.loader} />
      ) : null}

      {!isLoading && transactions.length === 0 ? (
        <View style={styles.emptyWrap}>
          <AppText
            variant="body"
            style={{ color: tokens.colors.textSecondaryOnSheet }}
            align="center">
            {isError ? t('home.transactionsError') : t('home.noTransactions')}
          </AppText>
          {!isError ? (
            <AppText
              variant="caption"
              style={{ color: tokens.colors.textMutedOnSheet }}
              align="center">
              {t('home.noTransactionsSub')}
            </AppText>
          ) : null}
        </View>
      ) : null}

      {transactions.map(tx => (
        <TransactionRow
          key={tx.id}
          tx={tx}
          onPress={() => void Linking.openURL(getExplorerTxLink(network, tx.hash))}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  loader: {
    marginVertical: 24,
  },
  emptyWrap: {
    paddingVertical: 32,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowPressed: {
    opacity: 0.85,
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowMiddle: {
    flex: 1,
    gap: 4,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
