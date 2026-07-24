import { Pressable, StyleSheet, View } from 'react-native';

import type { WalletTransaction } from '@shared/api/transactionHistory';
import { AppText } from '@shared/components/ui/AppText';
import { useAppTheme } from '@shared/theme/useAppTheme';

function shortAddress(value: string): string {
  if (value.length < 12) {
    return value;
  }
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}

function formatAmount(amount: string): string {
  const value = Number.parseFloat(amount);
  if (Number.isNaN(value)) {
    return '0';
  }
  if (value >= 1) {
    return value.toLocaleString('en-US', { maximumFractionDigits: 6 });
  }
  return value.toLocaleString('en-US', { maximumFractionDigits: 8 });
}

function formatWhen(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export type TransactionListItemProps = {
  tx: WalletTransaction;
  nativeSymbol: string;
  onPress: () => void;
  showTimestamp?: boolean;
};

export function TransactionListItem({
  tx,
  nativeSymbol,
  onPress,
  showTimestamp = false,
}: TransactionListItemProps) {
  const { tokens } = useAppTheme();
  const isIncoming = tx.direction === 'in';
  const symbol = tx.symbol ?? nativeSymbol;
  const status = tx.status ?? 'success';

  const statusLabel =
    status === 'pending' ? 'Pending' : status === 'failed' ? 'Failed' : null;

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
            backgroundColor:
              status === 'failed'
                ? tokens.colors.errorBg
                : status === 'pending'
                  ? tokens.colors.warningBg
                  : isIncoming
                    ? tokens.colors.successBg
                    : tokens.colors.accentGlow,
          },
        ]}>
        <AppText
          variant="label"
          weight="bold"
          color={
            status === 'failed'
              ? 'error'
              : status === 'pending'
                ? 'warning'
                : isIncoming
                  ? 'success'
                  : 'accent'
          }>
          {status === 'failed' ? '!' : status === 'pending' ? '…' : isIncoming ? '↓' : '↑'}
        </AppText>
      </View>
      <View style={styles.rowMiddle}>
        <AppText variant="body" weight="semibold" color="textOnSheet">
          {isIncoming ? 'Received' : 'Sent'}
          {tx.assetType === 'erc20' ? ' · Token' : ''}
        </AppText>
        <AppText variant="caption" color="textMutedOnSheet" numberOfLines={1}>
          {[statusLabel, shortAddress(tx.counterparty), showTimestamp ? formatWhen(tx.timestamp) : null]
            .filter(Boolean)
            .join(' · ')}
        </AppText>
      </View>
      <View style={styles.rowRight}>
        <AppText variant="body" weight="bold" color="textOnSheet">
          {isIncoming ? '+' : '-'}
          {formatAmount(tx.amountEth)}
        </AppText>
        <AppText variant="caption" color="textMutedOnSheet">
          {symbol}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
