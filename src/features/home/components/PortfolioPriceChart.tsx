import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { PriceChart } from '@features/home/components/PriceChart';
import {
  usePriceHistory,
  type ChartRangeDays,
} from '@features/wallet/hooks/usePriceHistory';
import { AppText } from '@shared/components/ui/AppText';
import { formatFiat } from '@shared/portfolio/fiat';
import { useFiatCurrency } from '@shared/stores/fiatStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

const RANGES: Array<{ days: ChartRangeDays; label: string }> = [
  { days: 1, label: '1D' },
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
];

type PortfolioPriceChartProps = {
  /** Optional ERC-20; defaults to native coin. */
  tokenAddress?: string | null;
  title?: string;
};

/** Historical price chart with range chips — native by default. */
export function PortfolioPriceChart({
  tokenAddress = null,
  title = 'Price chart',
}: PortfolioPriceChartProps) {
  const { tokens } = useAppTheme();
  const fiat = useFiatCurrency();
  const [days, setDays] = useState<ChartRangeDays>(7);
  const { data, isLoading, isError, refetch, isFetching } = usePriceHistory({
    days,
    tokenAddress,
  });

  const last = data && data.length > 0 ? data[data.length - 1].value : null;
  const first = data && data.length > 0 ? data[0].value : null;
  const rangeChange =
    first != null && last != null && first !== 0
      ? ((last - first) / first) * 100
      : null;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: tokens.colors.surface,
          borderColor: tokens.colors.cardBorder,
        },
        tokens.shadows.cardSoft,
      ]}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AppText variant="body" weight="bold" color="textOnSheet">
            {title}
          </AppText>
          <AppText variant="caption" color="textMuted">
            {last != null ? formatFiat(last, fiat) : '—'}
            {rangeChange != null
              ? ` · ${rangeChange >= 0 ? '+' : ''}${rangeChange.toFixed(2)}%`
              : ''}
          </AppText>
        </View>
        <View style={styles.ranges}>
          {RANGES.map(range => {
            const active = days === range.days;
            return (
              <Pressable
                key={range.days}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setDays(range.days)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? tokens.colors.accent
                      : tokens.colors.accentGlow,
                  },
                ]}>
                <AppText
                  variant="caption"
                  weight="bold"
                  style={{
                    color: active
                      ? tokens.colors.accentOnPrimary
                      : tokens.colors.accent,
                  }}>
                  {range.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {isLoading && !data ? (
        <View style={styles.state}>
          <ActivityIndicator color={tokens.colors.accent} />
        </View>
      ) : isError && !data ? (
        <Pressable style={styles.state} onPress={() => void refetch()}>
          <AppText variant="caption" color="error" align="center">
            Could not load chart
          </AppText>
          <AppText variant="caption" color="accent" align="center">
            Tap to retry
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.chartWrap}>
          <PriceChart points={data ?? []} height={132} />
          {isFetching ? (
            <AppText variant="caption" color="textMuted" style={styles.fetching}>
              Updating…
            </AppText>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: spacing.base,
    marginBottom: 24,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  ranges: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chartWrap: {
    marginTop: 4,
  },
  state: {
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  fetching: {
    marginTop: 4,
  },
});
