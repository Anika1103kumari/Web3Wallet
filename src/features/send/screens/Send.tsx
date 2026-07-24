import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HomeStackParamList } from '@app/navigation/types';
import { estimateGasFee, validateEthAddress } from '@crypto/transactions';
import type { GasFeeEstimate } from '@crypto/transactions';
import { useBalance } from '@features/wallet/hooks/useBalance';
import { useEthPrice } from '@features/wallet/hooks/useEthPrice';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
  TextField,
} from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type SendNavigation = NativeStackNavigationProp<HomeStackParamList, 'Send'>;
type SendRoute = RouteProp<HomeStackParamList, 'Send'>;

const STEPS = [
  'Enter a valid recipient address',
  'Choose amount — tap Max to use full balance',
  'Review fees, then confirm on the next screen',
];

function getAddressError(address: string): string | undefined {
  const trimmed = address.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  return validateEthAddress(trimmed) ? undefined : 'Invalid Ethereum address';
}

function formatBalance(eth: string): string {
  const n = Number.parseFloat(eth);
  if (Number.isNaN(n)) {
    return '0';
  }
  return n.toFixed(4);
}

export function Send() {
  const navigation = useNavigation<SendNavigation>();
  const route = useRoute<SendRoute>();
  const { tokens } = useAppTheme();
  const active = useActiveAccount();
  const walletAddress = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const { balanceEth } = useBalance();
  const { ethPriceUSD } = useEthPrice();

  const [toAddress, setToAddress] = useState(route.params?.toAddress ?? '');
  const [amountEth, setAmountEth] = useState(route.params?.amountEth ?? '');
  const [gasEstimate, setGasEstimate] = useState<GasFeeEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);

  // Apply values returned from ScanQr (merge navigation).
  useEffect(() => {
    if (route.params?.toAddress) {
      setToAddress(route.params.toAddress);
      setGasEstimate(null);
      setEstimateError(null);
    }
    if (route.params?.amountEth) {
      setAmountEth(route.params.amountEth);
      setGasEstimate(null);
      setEstimateError(null);
    }
  }, [route.params?.toAddress, route.params?.amountEth]);

  const addressError = getAddressError(toAddress);
  const isAddressValid = toAddress.trim().length > 0 && addressError === undefined;
  const isAmountEmpty = amountEth.trim().length === 0;
  const canProceed = isAddressValid && !isAmountEmpty;
  const chain = getChainConfig(network);
  const networkLabel = chain.label;
  const nativeSymbol = chain.nativeSymbol;

  const handleEstimateGas = async (): Promise<GasFeeEstimate | null> => {
    if (!canProceed) {
      return null;
    }

    setIsEstimating(true);
    setEstimateError(null);

    try {
      const estimate = await estimateGasFee(
        toAddress.trim(),
        amountEth.trim(),
        network,
        ethPriceUSD,
        walletAddress ?? undefined,
      );
      setGasEstimate(estimate);
      return estimate;
    } catch {
      setGasEstimate(null);
      setEstimateError('Could not estimate gas. Check address and amount.');
      return null;
    } finally {
      setIsEstimating(false);
    }
  };

  const handleContinue = async () => {
    if (!canProceed) {
      return;
    }

    const estimate = gasEstimate ?? (await handleEstimateGas());
    if (estimate === null || !estimate.isAffordable) {
      return;
    }

    navigation.navigate('ConfirmSend', {
      toAddress: toAddress.trim(),
      amountEth: amountEth.trim(),
      gasCostEth: estimate.gasCostEth,
    });
  };

  const handleMaxAmount = () => {
    const bal = Number.parseFloat(balanceEth);
    if (Number.isNaN(bal) || bal <= 0) {
      return;
    }
    const reserve = 0.0005;
    const max = Math.max(0, bal - reserve);
    setAmountEth(max.toFixed(6));
    setGasEstimate(null);
    setEstimateError(null);
  };

  const primaryLabel = gasEstimate ? 'Review transaction' : 'Continue';

  return (
    <FlowScreen
      title="Send"
      subtitle={`Send ${nativeSymbol} on ${networkLabel}`}
      headerExtra={
        <View
          style={[
            styles.networkPill,
            { backgroundColor: tokens.colors.accentGlow },
          ]}>
          <AppText variant="caption" color="accent" weight="bold">
            {networkLabel}
          </AppText>
        </View>
      }
      footer={
        <>
          <AppText variant="caption" color="textMutedOnSheet" align="center">
            {gasEstimate
              ? `Total ≈ ${gasEstimate.totalCostEth} ${nativeSymbol} incl. gas`
              : 'Fees are estimated when you continue'}
          </AppText>
          <Button
            label={primaryLabel}
            variant="primary"
            loading={isEstimating}
            disabled={!canProceed || (gasEstimate !== null && !gasEstimate.isAffordable)}
            onPress={() => void handleContinue()}
          />
        </>
      }
      bottomSlot={
        <SurfaceCard style={styles.tipsCard}>
          <AppText variant="label" color="textOnSheet" weight="bold">
            How it works
          </AppText>
          {STEPS.map((step, i) => (
            <View key={step} style={styles.stepRow}>
              <View
                style={[
                  styles.stepNum,
                  { backgroundColor: tokens.colors.accentGlow },
                ]}>
                <AppText variant="caption" color="accent" weight="bold">
                  {i + 1}
                </AppText>
              </View>
              <AppText variant="bodySmall" color="textSecondaryOnSheet" style={styles.stepText}>
                {step}
              </AppText>
            </View>
          ))}
        </SurfaceCard>
      }>
      <SurfaceCard style={styles.balanceCard}>
        <View style={styles.balanceRow}>
          <View>
            <AppText variant="caption" color="textMutedOnSheet">
              Available
            </AppText>
            <AppText variant="h3" color="textOnSheet" weight="bold">
              {formatBalance(balanceEth)} {nativeSymbol}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={handleMaxAmount}
            style={[styles.maxBtn, { borderColor: tokens.colors.accent }]}>
            <AppText variant="caption" color="accent" weight="bold">
              MAX
            </AppText>
          </Pressable>
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.formCard}>
        <TextField
          label="Recipient address"
          placeholder="0x…"
          autoCapitalize="none"
          autoCorrect={false}
          value={toAddress}
          valid={isAddressValid}
          error={addressError}
          containerStyle={styles.fieldInCard}
          onChangeText={text => {
            setToAddress(text);
            setGasEstimate(null);
            setEstimateError(null);
          }}
          rightSlot={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Scan QR code"
              hitSlop={8}
              onPress={() => navigation.navigate('ScanQr', { purpose: 'send' })}>
              <AppText variant="caption" color="accent" weight="bold">
                {isAddressValid ? '✓ QR' : 'QR'}
              </AppText>
            </Pressable>
          }
        />

        <TextField
          label={`Amount (${nativeSymbol})`}
          placeholder="0.0"
          keyboardType="decimal-pad"
          value={amountEth}
          containerStyle={styles.fieldInCardLast}
          onChangeText={text => {
            setAmountEth(text);
            setGasEstimate(null);
            setEstimateError(null);
          }}
        />
      </SurfaceCard>

      {estimateError !== null ? (
        <AppText variant="caption" color="error" style={styles.error}>
          {estimateError}
        </AppText>
      ) : null}

      {gasEstimate !== null ? (
        <SurfaceCard>
          <AppText variant="label" color="textOnSheet" weight="bold">
            Fee breakdown
          </AppText>
          <FeeRow label="Network fee" value={`${gasEstimate.gasCostEth} ${nativeSymbol}`} />
          <FeeRow label="Fee (USD)" value={`$${gasEstimate.gasCostUSD}`} />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <FeeRow
            label="Total (amount + gas)"
            value={`${gasEstimate.totalCostEth} ${nativeSymbol}`}
            bold
          />
          {!gasEstimate.isAffordable ? (
            <AppText variant="caption" color="error">
              Insufficient balance for amount + gas
            </AppText>
          ) : null}
        </SurfaceCard>
      ) : null}
    </FlowScreen>
  );
}

function FeeRow({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <View style={styles.feeRow}>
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
  networkPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  balanceCard: {
    marginBottom: spacing.base,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  maxBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  formCard: {
    marginBottom: spacing.base,
  },
  fieldInCard: {
    marginBottom: spacing.md,
  },
  fieldInCardLast: {
    marginBottom: 0,
  },
  error: {
    marginBottom: spacing.md,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  tipsCard: {
    gap: spacing.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    paddingTop: 2,
  },
});
