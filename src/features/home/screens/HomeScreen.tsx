import { useCallback, useState } from 'react';
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { HomeStackParamList } from '@app/navigation/types';
import { LatestPayments } from '@features/home/components/LatestPayments';
import { NotificationBell } from '@features/home/components/NotificationBell';
import {
  QuickActionButton,
  type QuickActionKey,
} from '@features/home/components/QuickActionButton';
import { WalletHeroCard } from '@features/home/components/WalletHeroCard';
import { useBalance } from '@features/wallet/hooks/useBalance';
import { HeroBackdrop } from '@shared/components/ui/HeroBackdrop';
import { AppText } from '@shared/components/ui/AppText';
import { useT } from '@shared/i18n';
import { getChainConfig } from '@shared/chains/config';
import { SUPPORTED_NETWORKS } from '@shared/chains/types';
import type { WalletNetwork } from '@shared/chains/types';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { useAppTheme } from '@shared/theme/useAppTheme';

type HomeNavigation = NativeStackNavigationProp<HomeStackParamList, 'HomeMain'>;

const QUICK_ACTIONS: { key: QuickActionKey; route: 'Send' | 'Receive' | null }[] = [
  { key: 'send', route: 'Send' },
  { key: 'bills', route: 'Receive' },
  { key: 'exchange', route: 'Send' },
  { key: 'history', route: null },
  { key: 'more', route: null },
];

function maskAddress(address: string): string {
  const clean = address.startsWith('0x') ? address.slice(2) : address;
  if (clean.length < 8) {
    return address;
  }
  return `${clean.slice(0, 4)} **** **** ${clean.slice(-4)}`;
}

function formatUsdDisplay(balanceUSD: string): string {
  const value = Number.parseFloat(balanceUSD);
  if (Number.isNaN(value)) {
    return '$0.00';
  }
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const { t } = useT();
  const { tokens, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const switchNetwork = useWalletStore(state => state.switchNetwork);
  const { balanceUSD, isLoading, refetch } = useBalance();

  const [refreshing, setRefreshing] = useState(false);
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [walletPage, setWalletPage] = useState(0);

  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor(tokens.colors.headerGradientStart);
      }
    }, [isDark, tokens.colors.headerGradientStart]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const displayName = t('home.walletUser');
  const usdDisplay = balanceVisible ? formatUsdDisplay(balanceUSD) : '••••••';
  const networkLabel = getChainConfig(network).label;

  const cycleNetwork = () => {
    const idx = SUPPORTED_NETWORKS.indexOf(network);
    const next = SUPPORTED_NETWORKS[(idx + 1) % SUPPORTED_NETWORKS.length] as WalletNetwork;
    switchNetwork(next);
  };

  return (
    <View style={[styles.root, { backgroundColor: tokens.colors.screenBackground }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={tokens.colors.accent}
            colors={[tokens.colors.accent]}
          />
        }>
        <View style={styles.heroSection}>
          <HeroBackdrop height={300} style={StyleSheet.absoluteFill} />

          <View style={[styles.heroContent, { paddingTop: insets.top + 12 }]}>
            <View style={styles.topBar}>
              <View style={styles.greetingBlock}>
                <AppText variant="caption" color="headerTextMuted">
                  {t('home.welcomeBack')}
                </AppText>
                <View style={styles.nameRow}>
                  <AppText variant="h2" weight="bold" color="headerText">
                    {t('home.hiName', { name: displayName })}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    style={[
                      styles.editPill,
                      { backgroundColor: tokens.colors.editPillBg },
                    ]}>
                    <AppText variant="caption" style={{ color: tokens.colors.editPillText }}>
                      {t('home.edit')}
                    </AppText>
                  </Pressable>
                </View>
              </View>

              <View style={styles.topActions}>
                <NotificationBell />
                <View
                  style={[
                    styles.profileAvatar,
                    {
                      borderColor: tokens.colors.avatarRing,
                      backgroundColor: tokens.colors.headerActionBg,
                    },
                  ]}>
                  <AppText variant="label" weight="bold" color="headerText">
                    {address ? address.slice(2, 4).toUpperCase() : '—'}
                  </AppText>
                </View>
              </View>
            </View>

            <AppText
              variant="caption"
              color="headerTextMuted"
              align="center"
              style={styles.walletsLabel}>
              {t('home.yourWallets')}
            </AppText>

            <WalletHeroCard
              balanceLabel={t('home.currentBalance')}
              balanceDisplay={usdDisplay}
              maskedAddress={address ? maskAddress(address) : '—'}
              networkLabel={networkLabel}
              isLoading={isLoading}
              onEditPress={() => setBalanceVisible(v => !v)}
            />

            <View style={styles.dots}>
              {[0, 1, 2].map(i => (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  onPress={() => setWalletPage(i)}
                  style={[
                    styles.dotItem,
                    {
                      backgroundColor:
                        walletPage === i
                          ? tokens.colors.carouselDotActive
                          : tokens.colors.carouselDot,
                    },
                  ]}
                />
              ))}
            </View>
          </View>
        </View>

        <View
          style={[
            styles.contentSheet,
            {
              backgroundColor: tokens.colors.contentSurface,
              borderTopLeftRadius: isDark ? 0 : tokens.radius.sheet,
              borderTopRightRadius: isDark ? 0 : tokens.radius.sheet,
              marginTop: isDark ? 4 : -20,
            },
          ]}>
          <View style={styles.quickRow}>
            {QUICK_ACTIONS.map(action => (
              <QuickActionButton
                key={action.key}
                actionKey={action.key}
                label={t(`home.${action.key}`)}
                onPress={() => {
                  if (action.route === 'Send') {
                    navigation.navigate('Send');
                  } else if (action.route === 'Receive') {
                    navigation.navigate('Receive');
                  } else if (action.key === 'history') {
                    void refetch();
                  } else if (action.key === 'more') {
                    cycleNetwork();
                  }
                }}
              />
            ))}
          </View>

          <LatestPayments />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  heroSection: {
    minHeight: 320,
  },
  heroContent: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  greetingBlock: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  editPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletsLabel: {
    marginBottom: 4,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
  },
  dotItem: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  contentSheet: {
    paddingTop: 28,
    paddingHorizontal: 20,
    minHeight: 400,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
    paddingHorizontal: 2,
  },
});
