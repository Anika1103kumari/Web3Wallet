import { useMemo } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@shared/api/queryKeys';
import { AppText, FlowScreen, SurfaceCard } from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useT } from '@shared/i18n';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useTokensStore } from '@shared/stores/tokensStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { getDefaultTokens } from '@shared/tokens/defaultTokens';
import { tokenStorageKey, type WatchedToken } from '@shared/tokens/types';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

function TokenAvatar({
  symbol,
  logoUri,
}: {
  symbol: string;
  logoUri: string | null;
}) {
  const { tokens } = useAppTheme();
  if (logoUri) {
    return <Image source={{ uri: logoUri }} style={styles.logo} />;
  }
  return (
    <View
      style={[styles.logoFallback, { backgroundColor: tokens.colors.accentGlow }]}>
      <AppText variant="caption" color="accent" weight="bold">
        {(symbol || '?').slice(0, 2).toUpperCase()}
      </AppText>
    </View>
  );
}

type TokenActionCardProps = {
  token: WatchedToken;
  actionLabel: string;
  actionColor: 'accent' | 'error';
  onAction: () => void;
};

function TokenActionCard({
  token,
  actionLabel,
  actionColor,
  onAction,
}: TokenActionCardProps) {
  const { tokens } = useAppTheme();

  return (
    <SurfaceCard style={styles.tokenCard}>
      <View style={styles.tokenRow}>
        <TokenAvatar symbol={token.symbol} logoUri={token.logoUri} />
        <View style={styles.tokenBody}>
          <AppText variant="body" weight="bold" color="textOnSheet">
            {token.symbol}
          </AppText>
          <AppText variant="caption" color="textMutedOnSheet" numberOfLines={1}>
            {token.name}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [
            styles.actionPill,
            {
              backgroundColor:
                actionColor === 'error'
                  ? tokens.colors.errorBg
                  : tokens.colors.accentGlow,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <AppText variant="caption" color={actionColor} weight="bold">
            {actionLabel}
          </AppText>
        </Pressable>
      </View>
    </SurfaceCard>
  );
}

export function ManageTokens() {
  const { t } = useT();
  const { tokens } = useAppTheme();
  const queryClient = useQueryClient();
  const network = useWalletStore(state => state.network);
  const active = useActiveAccount();
  const customTokens = useTokensStore(state => state.customTokens);
  const hiddenKeys = useTokensStore(state => state.hiddenKeys);
  const unhideToken = useTokensStore(state => state.unhideToken);
  const removeCustomToken = useTokensStore(state => state.removeCustomToken);

  const networkLabel = getChainConfig(network).label;

  const hiddenTokens: WatchedToken[] = useMemo(() => {
    const hidden = new Set(hiddenKeys);
    const items: WatchedToken[] = [];
    const seen = new Set<string>();

    for (const meta of getDefaultTokens(network)) {
      const key = tokenStorageKey(network, meta.address);
      if (!hidden.has(key)) {
        continue;
      }
      seen.add(key);
      items.push({
        ...meta,
        source: 'default',
        hidden: true,
        addedAt: 0,
      });
    }

    for (const [key, token] of Object.entries(customTokens)) {
      if (token.network !== network) {
        continue;
      }
      if (!hidden.has(key) && !token.hidden) {
        continue;
      }
      if (seen.has(key)) {
        continue;
      }
      items.push({ ...token, hidden: true });
    }

    return items;
  }, [network, customTokens, hiddenKeys]);

  const customVisible = useMemo(
    () =>
      Object.values(customTokens).filter(
        tkn =>
          tkn.network === network &&
          !tkn.hidden &&
          !hiddenKeys.includes(tokenStorageKey(network, tkn.address)),
      ),
    [customTokens, network, hiddenKeys],
  );

  const invalidate = async () => {
    if (active?.address) {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.tokenBalances(active.address, network),
      });
    }
  };

  const handleUnhide = (token: WatchedToken) => {
    unhideToken(network, token.address);
    void invalidate();
  };

  const handleRemove = (token: WatchedToken) => {
    Alert.alert(
      t('tokens.removeTitle'),
      t('tokens.removeMessage', { symbol: token.symbol }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('tokens.remove'),
          style: 'destructive',
          onPress: () => {
            removeCustomToken(network, token.address);
            void invalidate();
          },
        },
      ],
    );
  };

  return (
    <FlowScreen
      title={t('tokens.manage')}
      subtitle={t('tokens.manageDescription', { network: networkLabel })}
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
      }>
      <SurfaceCard style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <SummaryStat
            label={t('tokens.customTokens')}
            value={String(customVisible.length)}
          />
          <View
            style={[styles.summaryDivider, { backgroundColor: tokens.colors.cardBorder }]}
          />
          <SummaryStat
            label={t('tokens.hiddenTokens')}
            value={String(hiddenTokens.length)}
          />
        </View>
      </SurfaceCard>

      <AppText variant="label" color="textMutedOnSheet" style={styles.sectionLabel}>
        {t('tokens.customTokens')}
      </AppText>
      {customVisible.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <AppText variant="bodySmall" color="textMutedOnSheet" align="center">
            {t('tokens.noCustom')}
          </AppText>
        </SurfaceCard>
      ) : (
        customVisible.map(token => (
          <TokenActionCard
            key={token.address}
            token={token}
            actionLabel={t('tokens.remove')}
            actionColor="error"
            onAction={() => handleRemove(token)}
          />
        ))
      )}

      <AppText variant="label" color="textMutedOnSheet" style={styles.sectionLabel}>
        {t('tokens.hiddenTokens')}
      </AppText>
      {hiddenTokens.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <AppText variant="bodySmall" color="textMutedOnSheet" align="center">
            {t('tokens.noHidden')}
          </AppText>
        </SurfaceCard>
      ) : (
        <FlatList
          data={hiddenTokens}
          keyExtractor={item => item.address}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <TokenActionCard
              token={item}
              actionLabel={t('tokens.show')}
              actionColor="accent"
              onAction={() => handleUnhide(item)}
            />
          )}
        />
      )}
    </FlowScreen>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryStat}>
      <AppText variant="h2" color="textOnSheet" weight="bold" align="center">
        {value}
      </AppText>
      <AppText variant="caption" color="textMutedOnSheet" align="center">
        {label}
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
  summaryCard: {
    marginBottom: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryStat: {
    flex: 1,
    gap: 4,
  },
  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    marginHorizontal: spacing.md,
  },
  sectionLabel: {
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  emptyCard: {
    marginBottom: spacing.base,
    paddingVertical: spacing.xl,
  },
  tokenCard: {
    marginBottom: spacing.sm,
    paddingVertical: spacing.md,
  },
  tokenRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  tokenBody: {
    flex: 1,
    gap: 2,
  },
  actionPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
});
