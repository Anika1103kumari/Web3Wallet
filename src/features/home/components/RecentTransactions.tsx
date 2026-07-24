import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HomeStackParamList } from '@app/navigation/types';
import { TransactionListItem } from '@features/history/components/TransactionListItem';
import { useTransactions } from '@features/wallet/hooks/useTransactions';
import type { WalletTransaction } from '@shared/api/transactionHistory';
import { AppText } from '@shared/components/ui/AppText';
import { getChainConfig } from '@shared/chains/config';
import { useT } from '@shared/i18n';
import { useWalletStore } from '@shared/stores/walletStore';
import { useAppTheme } from '@shared/theme/useAppTheme';

type HomeNavigation = NativeStackNavigationProp<HomeStackParamList, 'HomeMain'>;

function toDetailsParams(tx: WalletTransaction): HomeStackParamList['TransactionDetails'] {
  return {
    id: tx.id,
    hash: tx.hash,
    direction: tx.direction,
    amount: tx.amountEth,
    symbol: tx.symbol ?? '',
    tokenAddress: tx.tokenAddress ?? null,
    counterparty: tx.counterparty,
    timestamp: tx.timestamp,
    status: (tx.status ?? 'success') as 'pending' | 'success' | 'failed',
    assetType: (tx.assetType ?? (tx.tokenAddress ? 'erc20' : 'native')) as
      | 'native'
      | 'erc20',
    errorMessage: tx.errorMessage,
  };
}

export function RecentTransactions() {
  const navigation = useNavigation<HomeNavigation>();
  const { t } = useT();
  const { tokens } = useAppTheme();
  const network = useWalletStore(state => state.network);
  const nativeSymbol = getChainConfig(network).nativeSymbol;
  const { data: transactions = [], isLoading, isError } = useTransactions();

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <AppText
          variant="body"
          weight="bold"
          style={{ color: tokens.colors.textOnSheet }}>
          {t('home.transactions')}
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('History')}>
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
        <TransactionListItem
          key={tx.id}
          tx={tx}
          nativeSymbol={nativeSymbol}
          onPress={() => navigation.navigate('TransactionDetails', toDetailsParams(tx))}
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
});
