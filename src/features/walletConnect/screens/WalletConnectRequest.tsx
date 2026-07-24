import { useMemo, useState } from 'react';
import { Alert, Image, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import {
  approveSessionProposal,
  approveSessionRequest,
  executeWalletConnectRequest,
  isSupportedWcMethod,
  rejectSessionProposal,
  rejectSessionRequest,
  summarizeWalletConnectRequest,
} from '@services/walletConnect';
import { getPrivateKey, getPrivateKeyForAccount } from '@services/keychain';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
} from '@shared/components/ui';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletConnectStore } from '@shared/stores/walletConnectStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

/**
 * Approves or rejects WalletConnect session proposals and signing requests.
 * Reads pending payloads from the WC store (set by WalletKit listeners).
 */
export function WalletConnectRequest() {
  const navigation = useNavigation();
  const { tokens } = useAppTheme();
  const active = useActiveAccount();
  const network = useWalletStore(state => state.network);
  const pendingProposal = useWalletConnectStore(state => state.pendingProposal);
  const pendingRequest = useWalletConnectStore(state => state.pendingRequest);
  const [busy, setBusy] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const proposalMeta = pendingProposal?.params.proposer.metadata;
  const requestSessionMeta = useMemo(() => {
    if (!pendingRequest) {
      return null;
    }
    // Peer metadata is on the session; proposal uses proposer — show method summary primarily.
    return summarizeWalletConnectRequest(pendingRequest);
  }, [pendingRequest]);

  const dappName =
    proposalMeta?.name ||
    (pendingRequest ? 'Connected dApp' : 'WalletConnect');
  const dappUrl = proposalMeta?.url || '';
  const dappIcon = proposalMeta?.icons?.[0] ?? null;

  const handleApproveProposal = async () => {
    if (!pendingProposal || !active?.address) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      await approveSessionProposal(pendingProposal, active.address);
      setResultMessage('Connected');
      setTimeout(() => navigation.goBack(), 600);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not approve connection (unsupported chains?)';
      setErrorMessage(message);
      try {
        await rejectSessionProposal(pendingProposal);
      } catch {
        // already failed approve
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRejectProposal = async () => {
    if (!pendingProposal) {
      navigation.goBack();
      return;
    }
    setBusy(true);
    try {
      await rejectSessionProposal(pendingProposal);
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Could not reject',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleApproveRequest = async () => {
    if (!pendingRequest || !active) {
      return;
    }
    const method = pendingRequest.params.request.method;
    if (!isSupportedWcMethod(method)) {
      setErrorMessage(`Unsupported method: ${method}`);
      await rejectSessionRequest(pendingRequest, `Unsupported method: ${method}`);
      return;
    }

    setBusy(true);
    setErrorMessage(null);
    try {
      const privateKey = active.id
        ? await getPrivateKeyForAccount(active.id)
        : await getPrivateKey();
      if (!privateKey) {
        throw new Error('Wallet key not available');
      }

      const result = await executeWalletConnectRequest(pendingRequest, {
        privateKey,
        address: active.address,
        fallbackNetwork: network,
      });
      await approveSessionRequest(pendingRequest, result);
      setResultMessage('Approved');
      setTimeout(() => navigation.goBack(), 600);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Request failed';
      setErrorMessage(message);
      try {
        await rejectSessionRequest(pendingRequest, message);
      } catch {
        // ignore secondary failure
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRejectRequest = async () => {
    if (!pendingRequest) {
      navigation.goBack();
      return;
    }
    setBusy(true);
    try {
      await rejectSessionRequest(pendingRequest);
      navigation.goBack();
    } catch (err) {
      Alert.alert(
        'Error',
        err instanceof Error ? err.message : 'Could not reject',
      );
    } finally {
      setBusy(false);
    }
  };

  if (!pendingProposal && !pendingRequest) {
    return (
      <FlowScreen title="WalletConnect" subtitle="No pending request">
        <SurfaceCard>
          <AppText variant="body" color="textMutedOnSheet" align="center">
            There is nothing to approve right now.
          </AppText>
          <Button label="Go back" variant="primary" onPress={() => navigation.goBack()} />
        </SurfaceCard>
      </FlowScreen>
    );
  }

  const isProposal = pendingProposal !== null;

  return (
    <FlowScreen
      title={isProposal ? 'Connection request' : 'Signature request'}
      subtitle={dappName}
      footer={
        resultMessage ? (
          <AppText variant="body" color="success" weight="bold" align="center">
            {resultMessage}
          </AppText>
        ) : (
          <>
            <Button
              label="Approve"
              variant="primary"
              loading={busy}
              disabled={busy}
              onPress={() =>
                void (isProposal ? handleApproveProposal() : handleApproveRequest())
              }
            />
            <Button
              label="Reject"
              variant="secondary"
              disabled={busy}
              onPress={() =>
                void (isProposal ? handleRejectProposal() : handleRejectRequest())
              }
            />
          </>
        )
      }>
      <SurfaceCard>
        <View style={styles.dappRow}>
          {dappIcon ? (
            <Image source={{ uri: dappIcon }} style={styles.icon} />
          ) : (
            <View
              style={[
                styles.iconFallback,
                { backgroundColor: tokens.colors.accentGlow },
              ]}>
              <AppText variant="label" color="accent" weight="bold">
                {(dappName || 'D').slice(0, 1).toUpperCase()}
              </AppText>
            </View>
          )}
          <View style={styles.dappBody}>
            <AppText variant="body" color="textOnSheet" weight="bold">
              {dappName}
            </AppText>
            {dappUrl ? (
              <AppText variant="caption" color="textMutedOnSheet" numberOfLines={1}>
                {dappUrl}
              </AppText>
            ) : null}
          </View>
        </View>

        {isProposal ? (
          <>
            <AppText variant="bodySmall" color="textSecondaryOnSheet">
              This dApp wants to connect to your wallet. Only approve sites you
              trust.
            </AppText>
            <AppText variant="caption" color="textMutedOnSheet">
              Account: {active?.address
                ? `${active.address.slice(0, 8)}…${active.address.slice(-6)}`
                : '—'}
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="label" color="textOnSheet" weight="bold">
              {requestSessionMeta?.title}
            </AppText>
            <AppText variant="bodySmall" color="textSecondaryOnSheet">
              {requestSessionMeta?.detail}
            </AppText>
            <AppText variant="caption" color="textMutedOnSheet">
              Method: {pendingRequest?.params.request.method}
            </AppText>
          </>
        )}
      </SurfaceCard>

      {errorMessage ? (
        <SurfaceCard style={styles.errorCard}>
          <AppText variant="label" color="error" weight="bold">
            Failed
          </AppText>
          <AppText variant="bodySmall" color="error">
            {errorMessage}
          </AppText>
        </SurfaceCard>
      ) : null}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  dappRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 14,
  },
  iconFallback: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dappBody: {
    flex: 1,
    gap: 2,
  },
  errorCard: {
    marginTop: spacing.base,
    gap: spacing.sm,
  },
});
