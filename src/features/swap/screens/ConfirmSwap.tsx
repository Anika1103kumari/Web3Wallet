import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { formatUnits } from 'viem';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { HomeStackParamList } from '@app/navigation/types';
import {
  ensureSwapAllowance,
  executeSwapTransaction,
  formatGasCostEth,
} from '@crypto/swapTransactions';
import { mapTransactionError } from '@crypto/transactions';
import { formatSwapRate } from '@shared/api/zeroEx';
import { queryKeys } from '@shared/api/queryKeys';
import { AppText, Button, FlowScreen, SurfaceCard } from '@shared/components/ui';
import { getChainConfig, getExplorerTxLink } from '@shared/chains/config';
import { useActiveAccount } from '@shared/stores/accountsStore';
import {
  createLocalTxId,
  useLocalTransactionsStore,
} from '@shared/stores/localTransactionsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { getPrivateKey, getPrivateKeyForAccount } from '@services/keychain';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Route = RouteProp<HomeStackParamList, 'ConfirmSwap'>;
type Navigation = NativeStackNavigationProp<HomeStackParamList, 'ConfirmSwap'>;

function formatAmount(raw: string, decimals: number): string {
  try {
    return Number(formatUnits(BigInt(raw), decimals)).toLocaleString('en-US', {
      maximumFractionDigits: 6,
    });
  } catch {
    return '—';
  }
}

export function ConfirmSwap() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const { tokens } = useAppTheme();
  const queryClient = useQueryClient();
  const network = useWalletStore(state => state.network);
  const chain = getChainConfig(network);
  const active = useActiveAccount();
  const walletAddress = active?.address ?? null;
  const addTransaction = useLocalTransactionsStore(state => state.addTransaction);
  const updateTransaction = useLocalTransactionsStore(
    state => state.updateTransaction,
  );

  const { sellToken, buyToken, sellAmount, slippageBps, quote } = route.params;

  const [phase, setPhase] = useState<
    'idle' | 'approving' | 'swapping' | 'done' | 'error'
  >('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [approveHash, setApproveHash] = useState<string | null>(null);

  const busy = phase === 'approving' || phase === 'swapping';

  const handleConfirm = async () => {
    if (!walletAddress) {
      setErrorMessage('No active wallet');
      setPhase('error');
      return;
    }

    setErrorMessage(null);
    const localId = createLocalTxId();
    addTransaction({
      id: localId,
      hash: null,
      network,
      accountAddress: walletAddress,
      direction: 'out',
      amount: sellAmount,
      symbol: sellToken.symbol,
      tokenAddress: sellToken.isNative ? null : sellToken.address,
      counterparty: `Swap → ${buyToken.symbol}`,
      timestamp: Date.now(),
      status: 'pending',
    });

    try {
      const privateKey = active?.id
        ? await getPrivateKeyForAccount(active.id)
        : await getPrivateKey();
      if (privateKey === null) {
        throw new Error('Wallet key not available');
      }

      if (quote.needsAllowance && quote.allowanceTarget) {
        setPhase('approving');
        const approval = await ensureSwapAllowance({
          privateKey,
          network,
          sellToken,
          spender: quote.allowanceTarget,
          amountWei: BigInt(quote.sellAmount),
        });
        if (approval) {
          setApproveHash(approval);
        }
      }

      setPhase('swapping');
      const { txHash: hash } = await executeSwapTransaction({
        privateKey,
        network,
        quote,
      });
      setTxHash(hash);
      updateTransaction(localId, { hash, status: 'success' });
      setPhase('done');

      void queryClient.invalidateQueries({
        queryKey: queryKeys.balance(walletAddress, network),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tokenBalances(walletAddress, network),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.transactionHistory(walletAddress, network),
      });
    } catch (error) {
      const message = mapTransactionError(error);
      setErrorMessage(message);
      setPhase('error');
      updateTransaction(localId, { status: 'failed', errorMessage: message });
    }
  };

  return (
    <FlowScreen
      title="Confirm swap"
      subtitle="Review before signing"
      footer={
        phase === 'done' && txHash ? (
          <Button
            label="Back to home"
            variant="primary"
            onPress={() => navigation.popToTop()}
          />
        ) : phase === 'error' ? (
          <>
            <Button
              label="Try again"
              variant="primary"
              onPress={() => {
                setPhase('idle');
                setErrorMessage(null);
                void handleConfirm();
              }}
            />
            <Button
              label="Cancel"
              variant="secondary"
              onPress={() => navigation.goBack()}
            />
          </>
        ) : (
          <Button
            label={
              phase === 'approving'
                ? 'Approving…'
                : phase === 'swapping'
                  ? 'Swapping…'
                  : quote.needsAllowance
                    ? 'Approve & swap'
                    : 'Confirm swap'
            }
            variant="primary"
            loading={busy}
            disabled={busy}
            onPress={() => void handleConfirm()}
          />
        )
      }>
      <SurfaceCard style={styles.card}>
        <Row
          label="You pay"
          value={`${sellAmount} ${sellToken.symbol}`}
        />
        <Row
          label="You receive"
          value={`${formatAmount(quote.buyAmount, buyToken.decimals)} ${buyToken.symbol}`}
        />
        <Row
          label="Min received"
          value={`${formatAmount(quote.minBuyAmount, buyToken.decimals)} ${buyToken.symbol}`}
        />
        <Row
          label="Rate"
          value={formatSwapRate(
            quote,
            sellToken.decimals,
            buyToken.decimals,
            sellToken.symbol,
            buyToken.symbol,
          )}
        />
        <Row
          label="Price impact"
          value={
            quote.priceImpactPercent == null
              ? '—'
              : `${quote.priceImpactPercent.toFixed(2)}%`
          }
        />
        <Row label="Slippage" value={`${(slippageBps / 100).toFixed(2)}%`} />
        <Row
          label="Est. network fee"
          value={`${formatGasCostEth(quote.gasCostWei)} ${chain.nativeSymbol}`}
        />
        <Row label="Network" value={chain.label} />
      </SurfaceCard>

      {quote.route.length > 0 ? (
        <SurfaceCard style={styles.card}>
          <AppText variant="caption" color="textMuted" weight="semibold">
            Route preview
          </AppText>
          {quote.route.map((fill, index) => (
            <AppText
              key={`${fill.source}-${index}`}
              variant="bodySmall"
              color="textOnSheet">
              {fill.source} · {(fill.proportionBps / 100).toFixed(1)}%
            </AppText>
          ))}
        </SurfaceCard>
      ) : null}

      {quote.needsAllowance ? (
        <SurfaceCard>
          <AppText variant="bodySmall" color="accent">
            This swap needs a one-time token approval, then the swap
            transaction.
          </AppText>
        </SurfaceCard>
      ) : null}

      {errorMessage ? (
        <SurfaceCard
          style={[styles.card, { borderColor: tokens.colors.error }]}>
          <AppText variant="bodySmall" color="error">
            {errorMessage}
          </AppText>
        </SurfaceCard>
      ) : null}

      {approveHash ? (
        <AppText variant="caption" color="textMuted">
          Approval: {approveHash.slice(0, 10)}…
        </AppText>
      ) : null}

      {txHash ? (
        <Pressable
          onPress={() =>
            void Linking.openURL(getExplorerTxLink(network, txHash))
          }>
          <SurfaceCard>
            <AppText variant="bodySmall" color="success" weight="bold">
              Swap submitted
            </AppText>
            <AppText variant="caption" color="accent">
              View on explorer
            </AppText>
          </SurfaceCard>
        </Pressable>
      ) : null}
    </FlowScreen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText
        variant="bodySmall"
        color="textOnSheet"
        weight="semibold"
        align="right"
        style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  value: {
    flex: 1,
  },
});
