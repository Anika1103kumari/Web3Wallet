import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HomeStackParamList } from '@app/navigation/types';
import { validateEthAddress } from '@crypto/transactions';
import {
  estimateErc20TransferGas,
  type Erc20GasEstimate,
} from '@crypto/tokenTransactions';
import { useAssetPrices } from '@features/wallet/hooks/useAssetPrices';
import { useEthPrice } from '@features/wallet/hooks/useEthPrice';
import { formatFiatAmount } from '@shared/api/tokenPrice';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
  TextField,
} from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useFiatCurrency } from '@shared/stores/fiatStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { useBalance } from '@features/wallet/hooks/useBalance';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Route = RouteProp<HomeStackParamList, 'SendToken'>;
type Navigation = NativeStackNavigationProp<HomeStackParamList, 'SendToken'>;

const STEPS = [
  'Enter a valid recipient address',
  'Enter amount — tap Max for your full token balance',
  'Review gas (paid in native coin), then confirm',
];

function getAddressError(address: string): string | undefined {
  const trimmed = address.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  return validateEthAddress(trimmed) ? undefined : 'Invalid Ethereum address';
}

function getAmountError(amount: string, balance: string): string | undefined {
  const trimmed = amount.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  const value = Number.parseFloat(trimmed);
  if (Number.isNaN(value) || value <= 0) {
    return 'Enter a valid amount';
  }
  if (value > Number.parseFloat(balance)) {
    return 'Insufficient token balance';
  }
  return undefined;
}

export function SendToken() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const { tokens } = useAppTheme();
  const active = useActiveAccount();
  const walletAddress = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const fiat = useFiatCurrency();
  const { ethPriceUSD } = useEthPrice();
  const { balanceEth } = useBalance();

  const { tokenAddress, symbol, name, decimals, logoUri, balance } = route.params;
  const chain = getChainConfig(network);
  const nativeSymbol = chain.nativeSymbol;
  const networkLabel = chain.label;

  const tokenRefs = useMemo(
    () => [{ address: tokenAddress, symbol }],
    [tokenAddress, symbol],
  );
  const { data: assetPrices } = useAssetPrices(tokenRefs);
  const tokenPrice =
    assetPrices?.tokens[tokenAddress.toLowerCase()]?.price ?? null;

  const [toAddress, setToAddress] = useState(route.params.scannedAddress ?? '');
  const [amount, setAmount] = useState('');
  const [gasEstimate, setGasEstimate] = useState<Erc20GasEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    if (route.params.scannedAddress) {
      setToAddress(route.params.scannedAddress);
      setGasEstimate(null);
      setEstimateError(null);
    }
  }, [route.params.scannedAddress]);

  const addressError = getAddressError(toAddress);
  const amountError = getAmountError(amount, balance);
  const isAddressValid = toAddress.trim().length > 0 && addressError === undefined;
  const isAmountValid = amount.trim().length > 0 && amountError === undefined;
  const canProceed = isAddressValid && isAmountValid && walletAddress !== null;

  const amountFiat = useMemo(
    () => formatFiatAmount(amount || '0', tokenPrice, fiat),
    [amount, tokenPrice, fiat],
  );

  const handleEstimateGas = async (): Promise<Erc20GasEstimate | null> => {
    if (!canProceed || !walletAddress) {
      return null;
    }

    setIsEstimating(true);
    setEstimateError(null);

    try {
      const estimate = await estimateErc20TransferGas({
        tokenAddress,
        toAddress: toAddress.trim(),
        amount: amount.trim(),
        decimals,
        network,
        fromAddress: walletAddress,
        ethPriceUSD,
      });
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

    navigation.navigate('ConfirmSendToken', {
      tokenAddress,
      symbol,
      name,
      decimals,
      logoUri,
      toAddress: toAddress.trim(),
      amount: amount.trim(),
      amountUSD: amountFiat,
      gasCostEth: estimate.gasCostEth,
      gasCostUSD: estimate.gasCostUSD,
    });
  };

  const handleMaxAmount = () => {
    const bal = Number.parseFloat(balance);
    if (Number.isNaN(bal) || bal <= 0) {
      return;
    }
    // Use full token balance (gas is paid in native).
    const precision = Math.min(decimals, 8);
    setAmount(bal.toFixed(precision).replace(/\.?0+$/, '') || '0');
    setGasEstimate(null);
    setEstimateError(null);
  };

  const resetEstimate = () => {
    setGasEstimate(null);
    setEstimateError(null);
  };

  return (
    <FlowScreen
      title={`Send ${symbol}`}
      subtitle={`${name} on ${networkLabel}`}
      headerExtra={
        <View
          style={[styles.networkPill, { backgroundColor: tokens.colors.accentGlow }]}>
          <AppText variant="caption" color="accent" weight="bold">
            {networkLabel}
          </AppText>
        </View>
      }
      footer={
        <>
          <AppText variant="caption" color="textMutedOnSheet" align="center">
            {gasEstimate
              ? `Gas ≈ ${gasEstimate.gasCostEth} ${nativeSymbol} ($${gasEstimate.gasCostUSD})`
              : 'Gas is paid in native coin, not the token'}
          </AppText>
          <Button
            label={gasEstimate ? 'Review transfer' : 'Continue'}
            variant="primary"
            loading={isEstimating}
            disabled={
              !canProceed || (gasEstimate !== null && !gasEstimate.isAffordable)
            }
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
              <AppText
                variant="bodySmall"
                color="textSecondaryOnSheet"
                style={styles.stepText}>
                {step}
              </AppText>
            </View>
          ))}
        </SurfaceCard>
      }>
      <SurfaceCard style={styles.balanceCard}>
        <View style={styles.balanceRow}>
          <View style={styles.tokenIdentity}>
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
                <AppText variant="caption" color="accent" weight="bold">
                  {symbol.slice(0, 2)}
                </AppText>
              </View>
            )}
            <View>
              <AppText variant="caption" color="textMutedOnSheet">
                Available
              </AppText>
              <AppText variant="h3" color="textOnSheet" weight="bold">
                {balance} {symbol}
              </AppText>
              <AppText variant="caption" color="textMutedOnSheet">
                ≈ {formatFiatAmount(balance, tokenPrice, fiat)}
              </AppText>
            </View>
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
        <AppText variant="caption" color="textMutedOnSheet">
          Gas balance: {Number.parseFloat(balanceEth).toFixed(5)} {nativeSymbol}
        </AppText>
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
            resetEstimate();
          }}
          rightSlot={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Scan QR code"
              hitSlop={8}
              onPress={() =>
                navigation.navigate('ScanQr', { purpose: 'sendToken' })
              }>
              <AppText variant="caption" color="accent" weight="bold">
                {isAddressValid ? '✓ QR' : 'QR'}
              </AppText>
            </Pressable>
          }
        />

        <TextField
          label={`Amount (${symbol})`}
          placeholder="0.0"
          keyboardType="decimal-pad"
          value={amount}
          error={amountError}
          hint={amount.trim() ? `≈ ${amountFiat}` : undefined}
          containerStyle={styles.fieldInCardLast}
          onChangeText={text => {
            setAmount(text);
            resetEstimate();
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
          <FeeRow label="You send" value={`${amount} ${symbol}`} />
          <FeeRow label="Fiat value" value={amountFiat} />
          <FeeRow
            label="Network fee"
            value={`${gasEstimate.gasCostEth} ${nativeSymbol}`}
          />
          <FeeRow label="Fee (USD)" value={`$${gasEstimate.gasCostUSD}`} />
          <View
            style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          {!gasEstimate.hasTokenBalance ? (
            <AppText variant="caption" color="error">
              Insufficient {symbol} balance
            </AppText>
          ) : null}
          {!gasEstimate.hasGasBalance ? (
            <AppText variant="caption" color="error">
              Not enough {nativeSymbol} for gas
            </AppText>
          ) : null}
          {gasEstimate.isAffordable ? (
            <AppText variant="caption" color="success">
              Ready to transfer
            </AppText>
          ) : null}
        </SurfaceCard>
      ) : null}
    </FlowScreen>
  );
}

function FeeRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.feeRow}>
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
  networkPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  balanceCard: {
    marginBottom: spacing.base,
    gap: spacing.md,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tokenIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 14,
  },
  logoFallback: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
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
    marginVertical: spacing.sm,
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
