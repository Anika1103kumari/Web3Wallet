import { useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@app/navigation/types';
import { TransactionListItem } from '@features/history/components/TransactionListItem';
import { useTransactionHistory } from '@features/wallet/hooks/useTransactionHistory';
import type { WalletTransaction } from '@shared/api/transactionHistory';
import { getChainConfig } from '@shared/chains/config';
import { AppText } from '@shared/components/ui/AppText';
import { BackButton } from '@shared/components/ui/BackButton';
import { SafeInsetsView } from '@shared/components/ui/SafeInsetsView';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<HomeStackParamList, 'History'>;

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

export function History() {
  const navigation = useNavigation<Navigation>();
  const { tokens, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const network = useWalletStore(state => state.network);
  const nativeSymbol = getChainConfig(network).nativeSymbol;
  const networkLabel = getChainConfig(network).label;
  const canvas = tokens.colors.flowCanvas;

  const {
    transactions,
    isLoading,
    isError,
    isRefreshing,
    isFetchingNextPage,
    hasNextPage,
    refetch,
    fetchNextPage,
  } = useTransactionHistory();

  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor(canvas);
      }
    }, [isDark, canvas]),
  );

  const openDetails = useCallback(
    (tx: WalletTransaction) => {
      navigation.navigate('TransactionDetails', toDetailsParams(tx));
    },
    [navigation],
  );

  const onEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <SafeInsetsView
      edges={['top', 'left', 'right']}
      style={[styles.root, { backgroundColor: canvas }]}>
      <View style={[styles.header, { borderBottomColor: tokens.colors.cardBorder }]}>
        <BackButton onPress={() => navigation.goBack()} />
        <View style={styles.headerCenter}>
          <AppText variant="h2" color="textOnSheet" weight="bold">
            History
          </AppText>
          <AppText variant="bodySmall" color="textMutedOnSheet">
            Native & ERC-20 on {networkLabel}
          </AppText>
        </View>
        <View
          style={[styles.networkPill, { backgroundColor: tokens.colors.accentGlow }]}>
          <AppText variant="caption" color="accent" weight="bold">
            {networkLabel}
          </AppText>
        </View>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TransactionListItem
            tx={item}
            nativeSymbol={nativeSymbol}
            showTimestamp
            onPress={() => openDetails(item)}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + spacing.xl },
          transactions.length === 0 && styles.listEmpty,
        ]}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.35}
        refreshControl={
          <RefreshControl
            refreshing={Boolean(isRefreshing)}
            onRefresh={() => void refetch()}
            tintColor={tokens.colors.accent}
            colors={[tokens.colors.accent]}
          />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={tokens.colors.accent} />
              <AppText variant="caption" color="textMutedOnSheet">
                Loading history…
              </AppText>
            </View>
          ) : isError ? (
            <View style={styles.centered}>
              <AppText variant="body" color="error" align="center">
                Could not load transactions
              </AppText>
              <Pressable onPress={() => void refetch()} hitSlop={8}>
                <AppText variant="label" color="accent" weight="semibold">
                  Try again
                </AppText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.centered}>
              <AppText variant="body" color="textSecondaryOnSheet" align="center">
                No transactions yet
              </AppText>
              <AppText variant="caption" color="textMutedOnSheet" align="center">
                Sends and receives will show up here
              </AppText>
            </View>
          )
        }
        ListFooterComponent={
          transactions.length === 0 ? null : isFetchingNextPage ? (
            <ActivityIndicator
              color={tokens.colors.accent}
              style={styles.footerLoader}
            />
          ) : hasNextPage ? (
            <Pressable onPress={() => void fetchNextPage()} style={styles.loadMore}>
              <AppText variant="label" color="accent" weight="semibold" align="center">
                Load more
              </AppText>
            </Pressable>
          ) : (
            <AppText
              variant="caption"
              color="textMutedOnSheet"
              align="center"
              style={styles.endLabel}>
              End of history
            </AppText>
          )
        }
      />
    </SafeInsetsView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.base,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerCenter: {
    flex: 1,
    gap: 4,
  },
  networkPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    flexGrow: 1,
  },
  listEmpty: {
    justifyContent: 'center',
  },
  centered: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: spacing.md,
  },
  footerLoader: {
    marginVertical: spacing.lg,
  },
  loadMore: {
    paddingVertical: spacing.lg,
  },
  endLabel: {
    paddingVertical: spacing.lg,
  },
});
