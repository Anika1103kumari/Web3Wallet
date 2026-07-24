import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { SettingsStackParamList } from '@app/navigation/types';
import {
  disconnectAllSessions,
  disconnectSession,
  initWalletConnect,
  refreshWalletConnectSessions,
} from '@services/walletConnect';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { useWalletConnectStore } from '@shared/stores/walletConnectStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<
  SettingsStackParamList,
  'WalletConnect'
>;

function formatExpiry(expiry: number): string {
  const ms = expiry * 1000 - Date.now();
  if (ms <= 0) {
    return 'Expired';
  }
  const hours = Math.round(ms / (1000 * 60 * 60));
  if (hours < 48) {
    return `Expires in ${hours}h`;
  }
  return `Expires in ${Math.round(hours / 24)}d`;
}

export function WalletConnectSessions() {
  const navigation = useNavigation<Navigation>();
  const { tokens } = useAppTheme();
  const status = useWalletConnectStore(state => state.status);
  const sessions = useWalletConnectStore(state => state.sessions);
  const error = useWalletConnectStore(state => state.error);
  const [busyTopic, setBusyTopic] = useState<string | null>(null);
  const [disconnectingAll, setDisconnectingAll] = useState(false);

  useEffect(() => {
    void initWalletConnect().catch(() => {
      // Error is mirrored into the store for UI.
    });
  }, []);

  const handleRefresh = useCallback(() => {
    void refreshWalletConnectSessions();
  }, []);

  const handleDisconnect = (topic: string, name: string) => {
    Alert.alert('Disconnect', `Disconnect from ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect',
        style: 'destructive',
        onPress: () => {
          setBusyTopic(topic);
          void disconnectSession(topic)
            .catch(err => {
              Alert.alert(
                'Error',
                err instanceof Error ? err.message : 'Could not disconnect',
              );
            })
            .finally(() => setBusyTopic(null));
        },
      },
    ]);
  };

  const handleDisconnectAll = () => {
    Alert.alert('Disconnect all', 'End every WalletConnect session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Disconnect all',
        style: 'destructive',
        onPress: () => {
          setDisconnectingAll(true);
          void disconnectAllSessions()
            .catch(err => {
              Alert.alert(
                'Error',
                err instanceof Error ? err.message : 'Could not disconnect',
              );
            })
            .finally(() => setDisconnectingAll(false));
        },
      },
    ]);
  };

  const statusLabel =
    status === 'ready'
      ? 'Connected to relay'
      : status === 'connecting'
        ? 'Connecting…'
        : status === 'error'
          ? 'Relay unavailable'
          : 'Not started';

  return (
    <FlowScreen
      title="WalletConnect"
      subtitle="Connected dApps"
      headerExtra={
        <View
          style={[
            styles.statusPill,
            {
              backgroundColor:
                status === 'ready'
                  ? tokens.colors.successBg
                  : tokens.colors.accentGlow,
            },
          ]}>
          <AppText
            variant="caption"
            weight="bold"
            color={status === 'ready' ? 'success' : 'accent'}>
            {statusLabel}
          </AppText>
        </View>
      }
      footer={
        <>
          <Button
            label="Pair with dApp"
            variant="primary"
            onPress={() => navigation.navigate('WalletConnectPair')}
          />
          {sessions.length > 0 ? (
            <Button
              label="Disconnect all"
              variant="danger"
              loading={disconnectingAll}
              onPress={handleDisconnectAll}
            />
          ) : null}
        </>
      }>
      {error ? (
        <SurfaceCard style={styles.errorCard}>
          <AppText variant="bodySmall" color="error">
            {error}
          </AppText>
        </SurfaceCard>
      ) : null}

      <Pressable onPress={handleRefresh} hitSlop={8}>
        <AppText variant="caption" color="accent" weight="semibold">
          Refresh sessions
        </AppText>
      </Pressable>

      {sessions.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <AppText variant="body" color="textOnSheet" weight="semibold" align="center">
            No active sessions
          </AppText>
          <AppText variant="bodySmall" color="textMutedOnSheet" align="center">
            Scan a WalletConnect QR or paste a wc: URI to connect a dApp.
          </AppText>
        </SurfaceCard>
      ) : (
        sessions.map(session => (
          <SurfaceCard key={session.topic} style={styles.sessionCard}>
            <View style={styles.sessionRow}>
              {session.icon ? (
                <Image source={{ uri: session.icon }} style={styles.icon} />
              ) : (
                <View
                  style={[
                    styles.iconFallback,
                    { backgroundColor: tokens.colors.accentGlow },
                  ]}>
                  <AppText variant="label" color="accent" weight="bold">
                    {(session.name || 'D').slice(0, 1).toUpperCase()}
                  </AppText>
                </View>
              )}
              <View style={styles.sessionBody}>
                <AppText variant="body" color="textOnSheet" weight="bold">
                  {session.name}
                </AppText>
                <AppText variant="caption" color="textMutedOnSheet" numberOfLines={1}>
                  {session.url || 'No URL'}
                </AppText>
                <AppText variant="caption" color="textMutedOnSheet">
                  {formatExpiry(session.expiry)} · {session.chains.length} chain
                  {session.chains.length === 1 ? '' : 's'}
                </AppText>
              </View>
            </View>
            <Button
              label="Disconnect"
              variant="secondary"
              size="sm"
              loading={busyTopic === session.topic}
              onPress={() => handleDisconnect(session.topic, session.name)}
            />
          </SurfaceCard>
        ))
      )}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  errorCard: {
    marginBottom: spacing.base,
  },
  emptyCard: {
    marginTop: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  sessionCard: {
    marginTop: spacing.base,
  },
  sessionRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 14,
  },
  iconFallback: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionBody: {
    flex: 1,
    gap: 2,
  },
});
