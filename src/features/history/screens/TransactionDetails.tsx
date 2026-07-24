import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';

import type { HomeStackParamList } from '@app/navigation/types';
import {
  getChainConfig,
  getExplorerAddressLink,
  getExplorerTxLink,
} from '@shared/chains/config';
import { AppText, Button, FlowScreen, SurfaceCard } from '@shared/components/ui';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Route = RouteProp<HomeStackParamList, 'TransactionDetails'>;

function formatWhen(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '—';
  }
}

function shortHash(hash: string): string {
  if (!hash || hash.length < 12) {
    return hash || '—';
  }
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}

export function TransactionDetails() {
  const route = useRoute<Route>();
  const { tokens } = useAppTheme();
  const network = useWalletStore(state => state.network);
  const chain = getChainConfig(network);

  const {
    hash,
    direction,
    amount,
    symbol,
    tokenAddress,
    counterparty,
    timestamp,
    status,
    assetType,
    errorMessage,
  } = route.params;

  const isIncoming = direction === 'in';
  const displaySymbol = symbol || chain.nativeSymbol;
  const hasExplorerTx = Boolean(hash) && !hash.startsWith('ltx_');

  const statusColor =
    status === 'failed' ? 'error' : status === 'pending' ? 'warning' : 'success';
  const statusLabel =
    status === 'failed' ? 'Failed' : status === 'pending' ? 'Pending' : 'Success';

  return (
    <FlowScreen
      title="Transaction"
      subtitle={isIncoming ? 'Incoming transfer' : 'Outgoing transfer'}
      footer={
        hasExplorerTx ? (
          <Button
            label="View on block explorer"
            variant="primary"
            onPress={() => void Linking.openURL(getExplorerTxLink(network, hash))}
          />
        ) : undefined
      }>
      <SurfaceCard>
        <View style={styles.amountHero}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor:
                  status === 'failed'
                    ? tokens.colors.errorBg
                    : status === 'pending'
                      ? tokens.colors.warningBg
                      : tokens.colors.successBg,
              },
            ]}>
            <AppText variant="caption" color={statusColor} weight="bold">
              {statusLabel}
            </AppText>
          </View>
          <AppText variant="caption" color="textMutedOnSheet">
            {isIncoming ? 'You received' : 'You sent'}
          </AppText>
          <AppText variant="h1" color="textOnSheet" weight="bold" style={styles.amount}>
            {isIncoming ? '+' : '-'}
            {amount} {displaySymbol}
          </AppText>
          <AppText variant="caption" color="textMutedOnSheet">
            {assetType === 'erc20' ? 'ERC-20 token' : `${chain.nativeSymbol} (native)`}
          </AppText>
        </View>

        <View style={[styles.divider, { backgroundColor: tokens.colors.cardBorder }]} />

        <DetailRow label="Status" value={statusLabel} />
        <DetailRow label="Network" value={chain.label} />
        <DetailRow label="Date" value={formatWhen(timestamp)} />
        <DetailRow
          label={isIncoming ? 'From' : 'To'}
          value={counterparty}
          mono
          onPress={() =>
            void Linking.openURL(getExplorerAddressLink(network, counterparty))
          }
        />
        {tokenAddress ? (
          <DetailRow
            label="Token contract"
            value={tokenAddress}
            mono
            onPress={() =>
              void Linking.openURL(getExplorerAddressLink(network, tokenAddress))
            }
          />
        ) : null}
        {hasExplorerTx ? (
          <DetailRow
            label="Transaction hash"
            value={shortHash(hash)}
            mono
            onPress={() => void Linking.openURL(getExplorerTxLink(network, hash))}
          />
        ) : (
          <DetailRow label="Transaction hash" value="Not broadcast yet" />
        )}
      </SurfaceCard>

      {errorMessage ? (
        <SurfaceCard style={styles.errorCard}>
          <AppText variant="label" color="error" weight="bold">
            Error
          </AppText>
          <AppText variant="bodySmall" color="error">
            {errorMessage}
          </AppText>
        </SurfaceCard>
      ) : null}

      {hasExplorerTx ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL(getExplorerTxLink(network, hash))}
          style={styles.explorerLink}>
          <AppText variant="label" color="accent" weight="semibold" align="center">
            Open in {chain.label} explorer →
          </AppText>
        </Pressable>
      ) : null}
    </FlowScreen>
  );
}

function DetailRow({
  label,
  value,
  mono,
  onPress,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <View style={styles.detailRow}>
      <AppText variant="caption" color="textMutedOnSheet">
        {label}
      </AppText>
      <AppText
        variant="caption"
        color={onPress ? 'accent' : 'textOnSheet'}
        weight="semibold"
        mono={mono}
        selectable
        style={styles.detailValue}>
        {value}
      </AppText>
    </View>
  );

  if (onPress) {
    return (
      <Pressable accessibilityRole="link" onPress={onPress}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  amountHero: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: spacing.sm,
  },
  amount: {
    fontSize: 32,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
  },
  detailRow: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  detailValue: {
    lineHeight: 18,
  },
  errorCard: {
    marginTop: spacing.base,
    gap: spacing.sm,
  },
  explorerLink: {
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
