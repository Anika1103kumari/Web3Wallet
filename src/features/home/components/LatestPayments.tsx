import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { useTransactions } from '@features/wallet/hooks/useTransactions';
import { AppText } from '@shared/components/ui/AppText';
import { getExplorerTxLink } from '@shared/chains/config';
import type { WalletTransaction } from '@shared/api/transactionHistory';
import { useT } from '@shared/i18n';
import { useWalletStore } from '@shared/stores/walletStore';
import { useAppTheme } from '@shared/theme/useAppTheme';

type PaymentFilter = 'received' | 'ordered';

function shortName(address: string): string {
  const tail = address.slice(-4);
  return `User ${tail}`;
}

function formatUsdFromEth(amountEth: string, ethUsd: number): string {
  const eth = Number.parseFloat(amountEth);
  if (Number.isNaN(eth)) {
    return '$0.00';
  }
  const usd = eth * ethUsd;
  return `$${usd.toFixed(2)}`;
}

type PaymentCardProps = {
  tx: WalletTransaction;
  ethUsd: number;
  onPress: () => void;
};

function PaymentCard({ tx, ethUsd, onPress }: PaymentCardProps) {
  const { tokens } = useAppTheme();
  const isIncoming = tx.direction === 'in';
  const initials = tx.counterparty.slice(2, 4).toUpperCase() || '??';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: tokens.colors.paymentCardBg,
          borderColor: tokens.colors.paymentCardBorder,
        },
        pressed && styles.cardPressed,
      ]}>
      <View style={styles.avatarWrap}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: isIncoming ? tokens.colors.successBg : tokens.colors.accentGlow },
          ]}>
          <AppText variant="label" weight="bold" color={isIncoming ? 'success' : 'accent'}>
            {initials}
          </AppText>
        </View>
        <View style={[styles.heartBadge, { backgroundColor: tokens.colors.accent }]}>
          <AppText variant="caption" style={{ color: tokens.colors.accentOnPrimary, fontSize: 9 }}>
            ♥
          </AppText>
        </View>
      </View>
      <AppText
        variant="caption"
        weight="semibold"
        align="center"
        numberOfLines={1}
        style={{ color: tokens.colors.textOnSheet, marginTop: 10 }}>
        {shortName(tx.counterparty)}
      </AppText>
      <AppText
        variant="body"
        weight="bold"
        align="center"
        style={{ color: tokens.colors.textOnSheet, marginTop: 4 }}>
        {formatUsdFromEth(tx.amountEth, ethUsd)}
      </AppText>
    </Pressable>
  );
}

export function LatestPayments() {
  const { t } = useT();
  const { tokens } = useAppTheme();
  const network = useWalletStore(state => state.network);
  const { data: transactions = [], isLoading, isError, refetch } = useTransactions();
  const [filter, setFilter] = useState<PaymentFilter>('received');

  const ethUsd = 3200;
  const filtered = transactions.filter(tx =>
    filter === 'received' ? tx.direction === 'in' : tx.direction === 'out',
  );

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <AppText variant="body" weight="bold" color="textOnSheet">
          {t('home.latestPayments')}
        </AppText>
        <View style={styles.filters}>
          <Pressable accessibilityRole="button" onPress={() => setFilter('received')}>
            <AppText
              variant="caption"
              weight={filter === 'received' ? 'bold' : 'regular'}
              style={{
                color:
                  filter === 'received'
                    ? tokens.colors.filterActive
                    : tokens.colors.filterInactive,
              }}>
              {t('home.received')}
            </AppText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setFilter('ordered')}>
            <AppText
              variant="caption"
              weight={filter === 'ordered' ? 'bold' : 'regular'}
              style={{
                color:
                  filter === 'ordered'
                    ? tokens.colors.filterActive
                    : tokens.colors.filterInactive,
              }}>
              {t('home.ordered')}
            </AppText>
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator color={tokens.colors.accent} style={styles.loader} />
      ) : null}

      {!isLoading && filtered.length === 0 ? (
        <View style={styles.empty}>
          <AppText variant="body" color="textSecondaryOnSheet" align="center">
            {isError ? t('home.transactionsError') : t('home.noTransactions')}
          </AppText>
          <Pressable accessibilityRole="button" onPress={() => void refetch()}>
            <AppText variant="caption" color="accent" align="center" weight="semibold">
              {t('common.refresh')}
            </AppText>
          </Pressable>
        </View>
      ) : null}

      {!isLoading && filtered.length > 0 ? (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={filtered}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <PaymentCard
              tx={item}
              ethUsd={ethUsd}
              onPress={() => void Linking.openURL(getExplorerTxLink(network, item.hash))}
            />
          )}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  filters: {
    flexDirection: 'row',
    gap: 16,
  },
  loader: {
    marginVertical: 24,
  },
  empty: {
    paddingVertical: 28,
    gap: 8,
  },
  listContent: {
    gap: 12,
    paddingRight: 20,
  },
  card: {
    width: 128,
    paddingVertical: 18,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
  },
  cardPressed: {
    opacity: 0.9,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
