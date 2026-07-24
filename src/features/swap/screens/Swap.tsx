import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { formatUnits } from 'viem';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@app/navigation/types';
import { useSwapQuote } from '@features/swap/hooks/useSwapQuote';
import { useBalance } from '@features/wallet/hooks/useBalance';
import { useTokenBalances } from '@features/wallet/hooks/useTokenBalances';
import { formatSwapRate } from '@shared/api/zeroEx';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import {
  isSwapSupportedNetwork,
  ZEROX_NATIVE_TOKEN,
  type SwapTokenRef,
} from '@shared/swap/types';
import { formatGasCostEth } from '@crypto/swapTransactions';
import { APP_FONTS } from '@shared/theme/fonts';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<HomeStackParamList, 'Swap'>;

const SLIPPAGE_PRESETS = [
  { label: '0.5%', bps: 50 },
  { label: '1%', bps: 100 },
  { label: '3%', bps: 300 },
] as const;

function formatAmount(raw: string, decimals: number): string {
  try {
    const n = Number(formatUnits(BigInt(raw), decimals));
    if (!Number.isFinite(n)) {
      return '0';
    }
    return n.toLocaleString('en-US', { maximumFractionDigits: 6 });
  } catch {
    return '0';
  }
}

function formatBalance(value: string): string {
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n)) {
    return '0';
  }
  if (n === 0) {
    return '0';
  }
  if (n < 0.0001) {
    return '<0.0001';
  }
  return n.toLocaleString('en-US', { maximumFractionDigits: 4 });
}

/** Keep amount inputs short and numeric — avoids the overflowing-zeros bug. */
function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length === 1) {
    return parts[0].slice(0, 12);
  }
  return `${parts[0].slice(0, 12)}.${parts.slice(1).join('').slice(0, 8)}`;
}

function FlipIcon({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 8h11M15 5l3 3-3 3M17 16H6M9 19l-3-3 3-3"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function TokenSelect({
  token,
  onPress,
}: {
  token: SwapTokenRef | null;
  onPress: () => void;
}) {
  const { tokens } = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Select token"
      onPress={onPress}
      style={({ pressed }) => [
        styles.tokenSelect,
        {
          backgroundColor: tokens.colors.surface,
          borderColor: tokens.colors.cardBorder,
          opacity: pressed ? 0.88 : 1,
        },
      ]}>
      {token?.logoUri ? (
        <Image source={{ uri: token.logoUri }} style={styles.tokenLogo} />
      ) : (
        <View
          style={[
            styles.tokenLogo,
            styles.tokenLogoFallback,
            { backgroundColor: tokens.colors.accentGlow },
          ]}>
          <AppText variant="caption" color="accent" weight="bold">
            {(token?.symbol ?? '?').slice(0, 2)}
          </AppText>
        </View>
      )}
      <AppText variant="body" color="textOnSheet" weight="bold">
        {token?.symbol ?? 'Select'}
      </AppText>
      <AppText variant="caption" color="textMuted">
        ▾
      </AppText>
    </Pressable>
  );
}

export function Swap() {
  const navigation = useNavigation<Navigation>();
  const { tokens } = useAppTheme();
  const insets = useSafeAreaInsets();
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const switchNetwork = useWalletStore(state => state.switchNetwork);
  const chain = getChainConfig(network);
  const { balanceEth } = useBalance();
  const { tokens: tokenBalances } = useTokenBalances();

  const sellOptions = useMemo((): SwapTokenRef[] => {
    const native: SwapTokenRef = {
      address: ZEROX_NATIVE_TOKEN,
      symbol: chain.nativeSymbol,
      name: chain.label,
      decimals: 18,
      logoUri: null,
      isNative: true,
    };
    const erc20s: SwapTokenRef[] = tokenBalances.map(row => ({
      address: row.token.address,
      symbol: row.token.symbol,
      name: row.token.name,
      decimals: row.token.decimals,
      logoUri: row.token.logoUri,
      isNative: false,
    }));
    return [native, ...erc20s];
  }, [chain.label, chain.nativeSymbol, tokenBalances]);

  const [sellToken, setSellToken] = useState<SwapTokenRef | null>(null);
  const [buyToken, setBuyToken] = useState<SwapTokenRef | null>(null);
  const [sellAmount, setSellAmount] = useState('');
  const [slippageBps, setSlippageBps] = useState(100);
  const [pickerSide, setPickerSide] = useState<'sell' | 'buy' | null>(null);

  const resolvedSell = sellToken ?? sellOptions[0] ?? null;
  const resolvedBuy =
    buyToken ??
    sellOptions.find(
      t =>
        t.address.toLowerCase() !==
        (resolvedSell?.address ?? '').toLowerCase(),
    ) ??
    null;

  const sellBalance = useMemo(() => {
    if (!resolvedSell) {
      return '0';
    }
    if (resolvedSell.isNative) {
      return balanceEth;
    }
    return (
      tokenBalances.find(
        row =>
          row.token.address.toLowerCase() ===
          resolvedSell.address.toLowerCase(),
      )?.balance ?? '0'
    );
  }, [resolvedSell, balanceEth, tokenBalances]);

  const supported = isSwapSupportedNetwork(network);

  const {
    data: quote,
    isFetching,
    isError,
    error,
    refetch,
  } = useSwapQuote({
    network,
    sellToken: resolvedSell,
    buyToken: resolvedBuy,
    sellAmount,
    slippageBps,
    taker: address,
    enabled: supported,
  });

  const amountError = useMemo(() => {
    if (!supported) {
      return undefined;
    }
    const trimmed = sellAmount.trim();
    if (!trimmed) {
      return undefined;
    }
    const n = Number.parseFloat(trimmed);
    if (Number.isNaN(n) || n <= 0) {
      return 'Enter a valid amount';
    }
    if (n > Number.parseFloat(sellBalance)) {
      return 'Insufficient balance';
    }
    return undefined;
  }, [sellAmount, sellBalance, supported]);

  const canReview =
    supported &&
    Boolean(quote) &&
    !amountError &&
    !isFetching &&
    resolvedSell != null &&
    resolvedBuy != null &&
    address != null;

  const receiveDisplay =
    quote && resolvedBuy
      ? formatAmount(quote.buyAmount, resolvedBuy.decimals)
      : sellAmount.trim().length > 0 && isFetching
        ? '…'
        : '0';

  const footerLabel = amountError
    ? amountError
    : isFetching
      ? 'Fetching quote…'
      : isError
        ? 'Quote unavailable'
        : canReview
          ? 'Review swap'
          : 'Enter an amount';

  const swapSides = () => {
    setSellToken(resolvedBuy);
    setBuyToken(resolvedSell);
    setSellAmount('');
  };

  const openConfirm = () => {
    if (!quote || !resolvedSell || !resolvedBuy) {
      return;
    }
    navigation.navigate('ConfirmSwap', {
      sellToken: resolvedSell,
      buyToken: resolvedBuy,
      sellAmount,
      slippageBps,
      quote,
    });
  };

  const pickToken = (token: SwapTokenRef) => {
    if (pickerSide === 'sell') {
      setSellToken(token);
      if (
        resolvedBuy &&
        token.address.toLowerCase() === resolvedBuy.address.toLowerCase()
      ) {
        setBuyToken(resolvedSell);
      }
    } else if (pickerSide === 'buy') {
      setBuyToken(token);
      if (
        resolvedSell &&
        token.address.toLowerCase() === resolvedSell.address.toLowerCase()
      ) {
        setSellToken(resolvedBuy);
      }
    }
    setPickerSide(null);
  };

  return (
    <FlowScreen
      title="Swap"
      subtitle={chain.label}
      footer={
        !supported ? (
          <Button
            label="Switch to Ethereum"
            variant="primary"
            onPress={() => switchNetwork('mainnet')}
          />
        ) : (
          <Button
            label={footerLabel}
            variant="primary"
            disabled={!canReview}
            onPress={openConfirm}
          />
        )
      }>
      {!supported ? (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: tokens.colors.accentGlow,
              borderColor: tokens.colors.cardBorder,
            },
          ]}>
          <AppText variant="body" weight="semibold" color="textOnSheet">
            Swaps aren’t available on {chain.label}
          </AppText>
          <AppText variant="caption" color="textMutedOnSheet">
            Use Ethereum, Polygon, or BNB Chain.
          </AppText>
          <View style={styles.bannerActions}>
            {(
              [
                ['mainnet', 'Ethereum'],
                ['polygon', 'Polygon'],
                ['bsc', 'BNB'],
              ] as const
            ).map(([id, label]) => (
              <Pressable
                key={id}
                onPress={() => switchNetwork(id)}
                style={[
                  styles.bannerChip,
                  { backgroundColor: tokens.colors.accent },
                ]}>
                <AppText
                  variant="caption"
                  weight="bold"
                  style={{ color: tokens.colors.accentOnPrimary }}>
                  {label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View
        style={[
          styles.swapPanel,
          {
            backgroundColor: tokens.colors.surfaceElevated,
            borderColor: tokens.colors.cardBorder,
            opacity: supported ? 1 : 0.5,
          },
        ]}
        pointerEvents={supported ? 'auto' : 'none'}>
        <View style={styles.leg}>
          <View style={styles.legHeader}>
            <AppText variant="caption" color="textMutedOnSheet">
              You pay
            </AppText>
            <Pressable
              onPress={() => setSellAmount(sanitizeAmountInput(sellBalance))}
              hitSlop={8}
              disabled={!supported}>
              <AppText variant="caption" color="textMutedOnSheet">
                {`Balance ${formatBalance(sellBalance)}`}
              </AppText>
            </Pressable>
          </View>
          <View style={styles.legBody}>
            <TextInput
              value={sellAmount}
              onChangeText={text => setSellAmount(sanitizeAmountInput(text))}
              placeholder="0"
              placeholderTextColor={tokens.colors.inputPlaceholder}
              keyboardType="decimal-pad"
              editable={supported}
              maxLength={22}
              numberOfLines={1}
              style={[
                styles.amountInput,
                {
                  color: amountError
                    ? tokens.colors.error
                    : tokens.colors.inputText,
                  fontFamily: APP_FONTS.bold,
                },
              ]}
            />
            <TokenSelect
              token={resolvedSell}
              onPress={() => setPickerSide('sell')}
            />
          </View>
          {amountError ? (
            <AppText variant="caption" color="error">
              {amountError}
            </AppText>
          ) : null}
        </View>

        <View style={styles.flipRow} pointerEvents="box-none">
          <View
            style={[
              styles.flipDivider,
              { backgroundColor: tokens.colors.cardBorder },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Flip tokens"
            onPress={swapSides}
            disabled={!supported}
            style={({ pressed }) => [
              styles.flipBtn,
              {
                backgroundColor: tokens.colors.surface,
                borderColor: tokens.colors.cardBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <FlipIcon color={tokens.colors.accent} />
          </Pressable>
          <View
            style={[
              styles.flipDivider,
              { backgroundColor: tokens.colors.cardBorder },
            ]}
          />
        </View>

        <View style={styles.leg}>
          <View style={styles.legHeader}>
            <AppText variant="caption" color="textMutedOnSheet">
              You receive
            </AppText>
            {isFetching ? (
              <ActivityIndicator size="small" color={tokens.colors.accent} />
            ) : null}
          </View>
          <View style={styles.legBody}>
            <AppText
              variant="h1"
              weight="bold"
              color="textOnSheet"
              style={styles.receiveAmount}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}>
              {receiveDisplay}
            </AppText>
            <TokenSelect
              token={resolvedBuy}
              onPress={() => setPickerSide('buy')}
            />
          </View>
        </View>
      </View>

      <SurfaceCard style={styles.detailsCard}>
        <AppText variant="caption" color="textMutedOnSheet" weight="semibold">
          Slippage tolerance
        </AppText>
        <View style={styles.slippageRow}>
          {SLIPPAGE_PRESETS.map(preset => {
            const activePreset = slippageBps === preset.bps;
            return (
              <Pressable
                key={preset.bps}
                onPress={() => setSlippageBps(preset.bps)}
                style={[
                  styles.slipChip,
                  {
                    backgroundColor: activePreset
                      ? tokens.colors.accent
                      : tokens.colors.surface,
                    borderColor: activePreset
                      ? tokens.colors.accent
                      : tokens.colors.cardBorder,
                  },
                ]}>
                <AppText
                  variant="caption"
                  weight="bold"
                  style={{
                    color: activePreset
                      ? tokens.colors.accentOnPrimary
                      : tokens.colors.textOnSheet,
                  }}>
                  {preset.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        {isError && supported ? (
          <Pressable onPress={() => void refetch()} style={styles.errorRow}>
            <AppText variant="caption" color="error" style={{ flex: 1 }}>
              {error instanceof Error ? error.message : 'Could not fetch quote'}
            </AppText>
            <AppText variant="caption" color="accent" weight="bold">
              Retry
            </AppText>
          </Pressable>
        ) : null}

        {quote && resolvedSell && resolvedBuy ? (
          <View style={styles.metaBlock}>
            <Meta
              label="Rate"
              value={formatSwapRate(
                quote,
                resolvedSell.decimals,
                resolvedBuy.decimals,
                resolvedSell.symbol,
                resolvedBuy.symbol,
              )}
            />
            <Meta
              label="Price impact"
              value={
                quote.priceImpactPercent == null
                  ? '—'
                  : `${quote.priceImpactPercent.toFixed(2)}%`
              }
              warn={
                quote.priceImpactPercent != null &&
                Math.abs(quote.priceImpactPercent) >= 3
              }
            />
            <Meta
              label="Minimum received"
              value={`${formatAmount(quote.minBuyAmount, resolvedBuy.decimals)} ${resolvedBuy.symbol}`}
            />
            <Meta
              label="Network fee"
              value={`${formatGasCostEth(quote.gasCostWei)} ${chain.nativeSymbol}`}
            />
            {quote.route.length > 0 ? (
              <Meta
                label="Route"
                value={quote.route
                  .map(f => `${f.source} ${(f.proportionBps / 100).toFixed(0)}%`)
                  .join(' → ')}
              />
            ) : null}
            {quote.needsAllowance ? (
              <AppText variant="caption" color="accent">
                Includes a one-time token approval
              </AppText>
            ) : null}
          </View>
        ) : (
          <AppText variant="caption" color="textMutedOnSheet">
            Quote details appear after you enter an amount
          </AppText>
        )}
      </SurfaceCard>

      <Modal
        visible={pickerSide !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerSide(null)}>
        <Pressable
          style={styles.sheetBackdrop}
          onPress={() => setPickerSide(null)}>
          <View
            style={[
              styles.sheetPanel,
              {
                backgroundColor: tokens.colors.surfaceElevated,
                borderColor: tokens.colors.cardBorder,
                paddingBottom: insets.bottom + 16,
              },
            ]}
            onStartShouldSetResponder={() => true}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: tokens.colors.cardBorder },
              ]}
            />
            <AppText
              variant="body"
              weight="bold"
              color="textOnSheet"
              style={styles.sheetTitle}>
              Select token
            </AppText>
            <FlatList
              data={sellOptions}
              keyExtractor={item => item.address}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => pickToken(item)}
                  style={[
                    styles.sheetRow,
                    { borderBottomColor: tokens.colors.cardBorder },
                  ]}>
                  {item.logoUri ? (
                    <Image source={{ uri: item.logoUri }} style={styles.logo} />
                  ) : (
                    <View
                      style={[
                        styles.logo,
                        styles.tokenLogoFallback,
                        { backgroundColor: tokens.colors.accentGlow },
                      ]}>
                      <AppText variant="caption" color="accent" weight="bold">
                        {item.symbol.slice(0, 2)}
                      </AppText>
                    </View>
                  )}
                  <View style={styles.sheetRowText}>
                    <AppText
                      variant="body"
                      weight="semibold"
                      color="textOnSheet">
                      {item.symbol}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {item.name}
                    </AppText>
                  </View>
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </FlowScreen>
  );
}

function Meta({
  label,
  value,
  warn,
}: {
  label: string;
  value: string;
  warn?: boolean;
}) {
  return (
    <View style={styles.metaRow}>
      <AppText variant="caption" color="textMuted">
        {label}
      </AppText>
      <AppText
        variant="caption"
        weight="semibold"
        color={warn ? 'error' : 'textOnSheet'}
        align="right"
        style={styles.metaValue}
        numberOfLines={2}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.base,
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  bannerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bannerChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  swapPanel: {
    borderWidth: 1,
    borderRadius: 20,
    padding: spacing.base,
    marginBottom: spacing.base,
    overflow: 'hidden',
  },
  leg: {
    gap: 10,
  },
  legHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  amountInput: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontSize: 32,
    lineHeight: 40,
    paddingVertical: 4,
  },
  receiveAmount: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontSize: 32,
    lineHeight: 40,
  },
  tokenSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  tokenLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  tokenLogoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
    zIndex: 2,
  },
  flipDivider: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  flipBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
  },
  detailsCard: {
    gap: spacing.sm,
  },
  slippageRow: {
    flexDirection: 'row',
    gap: 8,
  },
  slipChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  metaBlock: {
    gap: 8,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  metaValue: {
    flex: 1,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheetPanel: {
    maxHeight: '70%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    marginBottom: 8,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetRowText: {
    flex: 1,
    gap: 2,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 14,
  },
});
