import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@shared/components/ui/AppText';
import { useT } from '@shared/i18n';
import { useAppTheme } from '@shared/theme/useAppTheme';

type WalletHeroCardProps = {
  balanceLabel: string;
  balanceDisplay: string;
  maskedAddress: string;
  networkLabel: string;
  isLoading: boolean;
  onEditPress: () => void;
  /** e.g. "+2.4%" */
  changeDisplay?: string;
  /** Drives change color when provided. */
  change24hPercent?: number | null;
  offlineHint?: boolean;
};

export function WalletHeroCard({
  balanceLabel,
  balanceDisplay,
  maskedAddress,
  networkLabel,
  isLoading,
  onEditPress,
  changeDisplay,
  change24hPercent,
  offlineHint,
}: WalletHeroCardProps) {
  const { t } = useT();
  const { tokens, isDark } = useAppTheme();

  const gradX2 = isDark ? '100%' : '100%';
  const gradY2 = isDark ? '100%' : '0%';

  const changeColor =
    change24hPercent == null
      ? tokens.colors.walletCardTextMuted
      : change24hPercent >= 0
        ? '#E8FFB0'
        : '#FFB4B4';

  return (
    <View style={[styles.wrap, tokens.shadows.card]}>
      <View style={styles.card}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="walletGrad" x1="0%" y1="0%" x2={gradX2} y2={gradY2}>
              <Stop offset="0%" stopColor={tokens.colors.walletCardGradientStart} />
              <Stop
                offset="38%"
                stopColor={isDark ? 'rgba(212,225,87,0.5)' : tokens.colors.walletCardGradientStart}
              />
              <Stop offset="100%" stopColor={tokens.colors.walletCardGradientEnd} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" rx={28} ry={28} fill="url(#walletGrad)" />
        </Svg>

        <View style={styles.cardInner}>
          <View style={styles.topRow}>
            <View style={styles.balanceBlock}>
              <AppText
                variant="caption"
                style={{ color: tokens.colors.walletCardTextMuted }}>
                {balanceLabel}
              </AppText>
              {isLoading ? (
                <AppText variant="h2" style={{ color: tokens.colors.walletCardText }}>
                  …
                </AppText>
              ) : (
                <AppText
                  variant="h1"
                  weight="bold"
                  style={[styles.balance, { color: tokens.colors.walletCardText }]}>
                  {balanceDisplay}
                </AppText>
              )}
              {changeDisplay && !isLoading ? (
                <AppText
                  variant="caption"
                  weight="semibold"
                  style={{ color: changeColor, marginTop: 4 }}>
                  {changeDisplay} (24h)
                  {offlineHint ? ' · offline' : ''}
                </AppText>
              ) : null}
            </View>
            <View style={styles.networkBadge}>
              <View style={styles.mcCircles}>
                <View style={[styles.mcCircle, styles.mcRed]} />
                <View style={[styles.mcCircle, styles.mcOrange]} />
              </View>
              <AppText
                variant="caption"
                weight="semibold"
                style={{ color: tokens.colors.walletCardTextMuted, fontSize: 10 }}>
                {networkLabel}
              </AppText>
            </View>
          </View>

          <View style={styles.bottomRow}>
            <AppText variant="bodySmall" style={{ color: tokens.colors.walletCardTextMuted }}>
              {maskedAddress}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.editWallet')}
              onPress={onEditPress}
              style={styles.editBtn}>
              <Text style={styles.editIcon}>✎</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
  },
  card: {
    height: 188,
    borderRadius: 28,
    overflow: 'hidden',
  },
  cardInner: {
    flex: 1,
    padding: 22,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  balanceBlock: {
    flex: 1,
  },
  balance: {
    fontSize: 34,
    letterSpacing: -0.8,
    marginTop: 6,
  },
  networkBadge: {
    alignItems: 'flex-end',
    gap: 6,
  },
  mcCircles: {
    flexDirection: 'row',
  },
  mcCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -6,
    opacity: 0.9,
  },
  mcRed: {
    backgroundColor: '#EB001B',
  },
  mcOrange: {
    backgroundColor: '#F79E1B',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editIcon: {
    fontSize: 17,
    color: '#00332C',
  },
});
