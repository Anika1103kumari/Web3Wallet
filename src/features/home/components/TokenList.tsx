import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { HomeStackParamList } from '@app/navigation/types';
import { usePortfolio } from '@features/wallet/hooks/usePortfolio';
import { useTokenBalances } from '@features/wallet/hooks/useTokenBalances';
import { AppText } from '@shared/components/ui/AppText';
import { useT } from '@shared/i18n';
import { formatFiat, formatPercentChange } from '@shared/portfolio/fiat';
import { useFiatCurrency } from '@shared/stores/fiatStore';
import { useTokensStore } from '@shared/stores/tokensStore';
import { useWalletStore } from '@shared/stores/walletStore';
import type { TokenBalance } from '@shared/tokens/types';
import { useAppTheme } from '@shared/theme/useAppTheme';

type HomeNavigation = NativeStackNavigationProp<HomeStackParamList, 'HomeMain'>;

function formatTokenBalance(value: string): string {
  const num = Number.parseFloat(value);
  if (Number.isNaN(num)) {
    return '0';
  }
  if (num === 0) {
    return '0';
  }
  if (num >= 1_000_000) {
    return num.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  if (num >= 1) {
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 4,
    });
  }
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
  });
}

function TokenLogo({
  symbol,
  logoUri,
}: {
  symbol: string;
  logoUri: string | null;
}) {
  const { tokens } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const initials = (symbol || '?').slice(0, 2).toUpperCase();

  if (logoUri && !failed) {
    return (
      <Image
        source={{ uri: logoUri }}
        style={styles.logo}
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      />
    );
  }

  return (
    <View
      style={[
        styles.logoFallback,
        { backgroundColor: tokens.colors.accentGlow },
      ]}>
      <AppText variant="caption" color="accent" weight="bold">
        {initials}
      </AppText>
    </View>
  );
}

type TokenRowProps = {
  item: TokenBalance;
  fiatValue: string;
  changeDisplay: string;
  changePositive: boolean | null;
  onPress: () => void;
  onHide: () => void;
  onRemove?: () => void;
};

function TokenRow({
  item,
  fiatValue,
  changeDisplay,
  changePositive,
  onPress,
  onHide,
  onRemove,
}: TokenRowProps) {
  const { tokens } = useAppTheme();
  const { t } = useT();

  const handleLongPress = () => {
    const buttons: Array<{
      text: string;
      style?: 'cancel' | 'destructive' | 'default';
      onPress?: () => void;
    }> = [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tokens.send'),
        onPress,
      },
      {
        text: t('tokens.hide'),
        onPress: onHide,
      },
    ];

    if (item.token.source === 'custom' && onRemove) {
      buttons.push({
        text: t('tokens.remove'),
        style: 'destructive',
        onPress: onRemove,
      });
    }

    Alert.alert(item.token.symbol, item.token.name, buttons);
  };

  const changeColor =
    changePositive == null
      ? tokens.colors.textMuted
      : changePositive
        ? tokens.colors.success
        : tokens.colors.error;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onLongPress={handleLongPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: tokens.colors.surface,
          borderColor: tokens.colors.cardBorder,
          opacity: pressed ? 0.9 : 1,
        },
        tokens.shadows.cardSoft,
      ]}>
      <TokenLogo symbol={item.token.symbol} logoUri={item.token.logoUri} />
      <View style={styles.rowBody}>
        <AppText variant="body" weight="bold" color="textOnSheet">
          {item.token.symbol}
        </AppText>
        <AppText variant="caption" color="textMuted" numberOfLines={1}>
          {item.token.name}
        </AppText>
      </View>
      <View style={styles.rowRight}>
        <AppText variant="body" weight="bold" color="textOnSheet" align="right">
          {formatTokenBalance(item.balance)}
        </AppText>
        <AppText variant="caption" color="textMuted" align="right">
          {fiatValue}
        </AppText>
        <AppText
          variant="caption"
          weight="semibold"
          align="right"
          style={{ color: changeColor }}>
          {changeDisplay}
        </AppText>
      </View>
    </Pressable>
  );
}

type TokenListProps = {
  onImportPress?: () => void;
};

export function TokenList({ onImportPress }: TokenListProps) {
  const navigation = useNavigation<HomeNavigation>();
  const { t } = useT();
  const { tokens: themeTokens } = useAppTheme();
  const fiat = useFiatCurrency();
  const network = useWalletStore(state => state.network);
  const hideToken = useTokensStore(state => state.hideToken);
  const removeCustomToken = useTokensStore(state => state.removeCustomToken);
  const { tokens, isLoading, isError, refetch } = useTokenBalances();
  const { snapshot } = usePortfolio();

  const holdingByAddress = useMemo(() => {
    const map = new Map<string, (typeof snapshot.holdings)[number]>();
    for (const holding of snapshot.holdings) {
      if (holding.address) {
        map.set(holding.address.toLowerCase(), holding);
      }
    }
    return map;
  }, [snapshot.holdings]);

  const themed = useMemo(
    () => ({
      importPillBg: themeTokens.colors.accentGlow,
    }),
    [themeTokens.colors.accentGlow],
  );

  const openSend = (item: TokenBalance) => {
    navigation.navigate('SendToken', {
      tokenAddress: item.token.address,
      symbol: item.token.symbol,
      name: item.token.name,
      decimals: item.token.decimals,
      logoUri: item.token.logoUri,
      balance: item.balance,
    });
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppText variant="body" weight="bold" color="textOnSheet">
          {t('tokens.title')}
        </AppText>
        {onImportPress ? (
          <Pressable
            accessibilityRole="button"
            onPress={onImportPress}
            hitSlop={8}
            style={[styles.importPill, { backgroundColor: themed.importPillBg }]}>
            <AppText variant="caption" color="accent" weight="bold">
              + {t('tokens.import')}
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View
          style={[
            styles.stateCard,
            {
              backgroundColor: themeTokens.colors.surface,
              borderColor: themeTokens.colors.cardBorder,
            },
          ]}>
          <ActivityIndicator color={themeTokens.colors.accent} />
          <AppText variant="caption" color="textMuted" style={styles.centerText}>
            {t('tokens.loading')}
          </AppText>
        </View>
      ) : isError ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void refetch()}
          style={[
            styles.stateCard,
            {
              backgroundColor: themeTokens.colors.surface,
              borderColor: themeTokens.colors.cardBorder,
            },
          ]}>
          <AppText variant="bodySmall" color="error" align="center">
            {t('tokens.loadError')}
          </AppText>
          <AppText
            variant="caption"
            color="accent"
            align="center"
            style={styles.centerText}>
            {t('common.refresh')}
          </AppText>
        </Pressable>
      ) : tokens.length === 0 ? (
        <View
          style={[
            styles.stateCard,
            {
              backgroundColor: themeTokens.colors.surface,
              borderColor: themeTokens.colors.cardBorder,
            },
          ]}>
          <AppText variant="bodySmall" color="textMuted" align="center">
            {t('tokens.empty')}
          </AppText>
          {onImportPress ? (
            <Pressable onPress={onImportPress} hitSlop={8}>
              <AppText
                variant="caption"
                color="accent"
                align="center"
                weight="semibold"
                style={styles.centerText}>
                {t('tokens.importHint')}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.list}>
          <AppText variant="caption" color="textMuted">
            {t('tokens.sendHint')}
          </AppText>
          {tokens.map(item => {
            const holding = holdingByAddress.get(item.token.address.toLowerCase());
            const fiatValue =
              holding && holding.price != null
                ? formatFiat(holding.value, fiat)
                : '—';
            const changePct = holding?.change24hPercent ?? null;
            return (
              <TokenRow
                key={`${item.token.network}:${item.token.address}`}
                item={item}
                fiatValue={fiatValue}
                changeDisplay={formatPercentChange(changePct)}
                changePositive={
                  changePct == null ? null : changePct >= 0
                }
                onPress={() => openSend(item)}
                onHide={() => hideToken(network, item.token.address)}
                onRemove={
                  item.token.source === 'custom'
                    ? () => removeCustomToken(network, item.token.address)
                    : undefined
                }
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  importPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 14,
  },
  logoFallback: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  stateCard: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  centerText: {
    marginTop: 4,
  },
});
