import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HomeStackParamList } from '@app/navigation/types';
import { useQueryClient } from '@tanstack/react-query';

import { mapTransactionError, sendETH } from '@crypto/transactions';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { getPrivateKey, getPrivateKeyForAccount } from '@services/keychain';
import { getChainConfig, getExplorerTxLink } from '@shared/chains/config';
import { queryKeys } from '@shared/api/queryKeys';
import { AppText, Button, FlowScreen, SurfaceCard } from '@shared/components/ui';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type ConfirmSendRoute = RouteProp<HomeStackParamList, 'ConfirmSend'>;
type ConfirmSendNavigation = NativeStackNavigationProp<
  HomeStackParamList,
  'ConfirmSend'
>;

function addEthAmount(a: string, b: string): string {
  const sum = Number.parseFloat(a) + Number.parseFloat(b);
  if (Number.isNaN(sum)) {
    return '0.0000';
  }
  return sum.toFixed(4);
}

export function ConfirmSendScreen() {
  const navigation = useNavigation<ConfirmSendNavigation>();
  const route = useRoute<ConfirmSendRoute>();
  const { tokens } = useAppTheme();
  const queryClient = useQueryClient();
  const network = useWalletStore(state => state.network);
  const active = useActiveAccount();
  const walletAddress = active?.address ?? null;
  const nativeSymbol = getChainConfig(network).nativeSymbol;

  const { toAddress, amountEth, gasCostEth } = route.params;
  const totalEth = addEthAmount(amountEth, gasCostEth);

  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  const handleConfirmSend = async () => {
    setIsSending(true);
    setErrorMessage(null);

    try {
      const privateKey =
        active?.id ? await getPrivateKeyForAccount(active.id) : await getPrivateKey();
      if (privateKey === null) {
        throw new Error('Wallet key not available');
      }

      const { txHash: hash } = await sendETH(
        privateKey,
        toAddress,
        amountEth,
        network,
      );
      setTxHash(hash);

      if (walletAddress) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.balance(walletAddress, network),
        });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.transactions(walletAddress, network),
        });
      }
    } catch (error) {
      setTxHash(null);
      setErrorMessage(mapTransactionError(error));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <FlowScreen
      title="Confirm"
      subtitle="Check details before sending"
      footer={
        txHash !== null ? (
          <Button label="Back to home" variant="primary" onPress={() => navigation.popToTop()} />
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
        txHash === null ? (
          <AppText variant="caption" color="textMutedOnSheet" align="center">
            Funds leave your wallet after you confirm. This cannot be undone.
          </AppText>
        ) : null
      }>
      <SurfaceCard>
        <View style={styles.amountHero}>
          <AppText variant="caption" color="textMutedOnSheet">
            You send
          </AppText>
          <AppText variant="h1" color="textOnSheet" weight="bold" style={styles.amount}>
            {amountEth} {nativeSymbol}
          </AppText>
        </View>
        <View style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]} />
        <SummaryRow label="To" value={toAddress} mono />
        <SummaryRow label="Network fee" value={`${gasCostEth} ${nativeSymbol}`} />
        <SummaryRow label="Total debited" value={`${totalEth} ${nativeSymbol}`} bold />
      </SurfaceCard>

      {errorMessage !== null ? (
        <SurfaceCard style={styles.errorCard}>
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
            onPress={() => void Linking.openURL(getExplorerTxLink(network, txHash))}>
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
  bold,
}: {
  label: string;
  value: string;
  mono?: boolean;
  bold?: boolean;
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
      <AppText
        variant={bold ? 'body' : 'caption'}
        color="textOnSheet"
        weight={bold ? 'bold' : 'semibold'}>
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
  amount: {
    fontSize: 36,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
  },
  rowStack: { gap: spacing.xs },
  rowInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  errorCard: {
    marginTop: spacing.base,
  },
});
