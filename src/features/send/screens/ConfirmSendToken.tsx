import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import type { HomeStackParamList } from '@app/navigation/types';
import {
  mapErc20TransferError,
  sendErc20,
} from '@crypto/tokenTransactions';
import { getPrivateKey, getPrivateKeyForAccount } from '@services/keychain';
import { queryKeys } from '@shared/api/queryKeys';
import { getChainConfig, getExplorerTxLink } from '@shared/chains/config';
import { AppText, Button, FlowScreen, SurfaceCard } from '@shared/components/ui';
import { useActiveAccount } from '@shared/stores/accountsStore';
import {
  createLocalTxId,
  useLocalTransactionsStore,
} from '@shared/stores/localTransactionsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Route = RouteProp<HomeStackParamList, 'ConfirmSendToken'>;
type Navigation = NativeStackNavigationProp<HomeStackParamList, 'ConfirmSendToken'>;

export function ConfirmSendToken() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const { tokens } = useAppTheme();
  const queryClient = useQueryClient();
  const network = useWalletStore(state => state.network);
  const active = useActiveAccount();
  const walletAddress = active?.address ?? null;
  const addTransaction = useLocalTransactionsStore(state => state.addTransaction);
  const updateTransaction = useLocalTransactionsStore(state => state.updateTransaction);
  const nativeSymbol = getChainConfig(network).nativeSymbol;

  const {
    tokenAddress,
    symbol,
    name,
    decimals,
    logoUri,
    toAddress,
    amount,
    amountUSD,
    gasCostEth,
    gasCostUSD,
  } = route.params;

  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  const handleConfirmSend = async () => {
    if (!walletAddress) {
      setErrorMessage('No active wallet');
      return;
    }

    setIsSending(true);
    setErrorMessage(null);

    const localId = createLocalTxId();
    addTransaction({
      id: localId,
      hash: null,
      network,
      accountAddress: walletAddress,
      direction: 'out',
      amount,
      symbol,
      tokenAddress,
      counterparty: toAddress,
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

      const { txHash: hash } = await sendErc20({
        privateKey,
        tokenAddress,
        toAddress,
        amount,
        decimals,
        network,
      });

      setTxHash(hash);
      updateTransaction(localId, { hash, status: 'success' });

      void queryClient.invalidateQueries({
        queryKey: queryKeys.tokenBalances(walletAddress, network),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.balance(walletAddress, network),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.transactionHistory(walletAddress, network),
      });
    } catch (error) {
      const message = mapErc20TransferError(error, symbol);
      setTxHash(null);
      setErrorMessage(message);
      updateTransaction(localId, { status: 'failed', errorMessage: message });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <FlowScreen
      title="Confirm"
      subtitle={`Send ${symbol}`}
      footer={
        txHash !== null ? (
          <Button
            label="Back to home"
            variant="primary"
            onPress={() => navigation.popToTop()}
          />
        ) : errorMessage !== null ? (
          <>
            <Button
              label="Try again"
              variant="primary"
              loading={isSending}
              disabled={isSending}
              onPress={() => void handleConfirmSend()}
            />
            <Button
              label="Cancel"
              variant="secondary"
              disabled={isSending}
              onPress={() => navigation.goBack()}
            />
          </>
        ) : (
          <Button
            label="Confirm & send"
            variant="primary"
            loading={isSending}
            disabled={isSending}
            onPress={() => void handleConfirmSend()}
          />
        )
      }
      bottomSlot={
        txHash === null && errorMessage === null ? (
          <AppText variant="caption" color="textMutedOnSheet" align="center">
            Tokens leave your wallet after you confirm. This cannot be undone.
          </AppText>
        ) : null
      }>
      <SurfaceCard>
        <View style={styles.amountHero}>
          {logoUri && !logoFailed ? (
            <Image
              source={{ uri: logoUri }}
              style={styles.logo}
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <View
              style={[
                styles.logoFallback,
                { backgroundColor: tokens.colors.accentGlow },
              ]}>
              <AppText variant="body" color="accent" weight="bold">
                {symbol.slice(0, 2)}
              </AppText>
            </View>
          )}
          <AppText variant="caption" color="textMutedOnSheet">
            You send
          </AppText>
          <AppText variant="h1" color="textOnSheet" weight="bold" style={styles.amount}>
            {amount} {symbol}
          </AppText>
          <AppText variant="body" color="textMutedOnSheet">
            ≈ {amountUSD}
          </AppText>
          <AppText variant="caption" color="textMutedOnSheet">
            {name}
          </AppText>
        </View>

        <View style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]} />

        <SummaryRow label="To" value={toAddress} mono />
        <SummaryRow label="Network" value={getChainConfig(network).label} />
        <SummaryRow
          label="Network fee"
          value={`${gasCostEth} ${nativeSymbol} ($${gasCostUSD})`}
        />
      </SurfaceCard>

      {errorMessage !== null ? (
        <SurfaceCard style={styles.errorCard}>
          <AppText variant="label" color="error" weight="bold">
            Transfer failed
          </AppText>
          <AppText variant="body" color="error">
            {errorMessage}
          </AppText>
        </SurfaceCard>
      ) : null}

      {txHash !== null ? (
        <SurfaceCard>
          <AppText variant="label" color="success" weight="bold">
            Sent successfully
          </AppText>
          <AppText variant="caption" color="textMutedOnSheet" mono selectable>
            {txHash}
          </AppText>
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              void Linking.openURL(getExplorerTxLink(network, txHash))
            }>
            <AppText variant="label" color="accent" weight="semibold">
              View on explorer →
            </AppText>
          </Pressable>
        </SurfaceCard>
      ) : null}
    </FlowScreen>
  );
}

function SummaryRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  if (mono) {
    return (
      <View style={styles.rowStack}>
        <AppText variant="caption" color="textMutedOnSheet">
          {label}
        </AppText>
        <AppText variant="caption" color="textOnSheet" mono selectable>
          {value}
        </AppText>
      </View>
    );
  }

  return (
    <View style={styles.rowInline}>
      <AppText variant="caption" color="textMutedOnSheet">
        {label}
      </AppText>
      <AppText variant="caption" color="textOnSheet" weight="semibold">
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  amountHero: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },
  logoFallback: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  amount: {
    fontSize: 34,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
  },
  rowStack: { gap: spacing.xs, marginTop: spacing.sm },
  rowInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: 12,
  },
  errorCard: {
    marginTop: spacing.base,
    gap: spacing.sm,
  },
});
