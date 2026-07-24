/**
 * WalletConnect v2 (Reown WalletKit) client for this wallet.
 *
 * Why a thin service module:
 * - Keeps relay/session details out of React components.
 * - Sessions are persisted by WalletConnect Core (AsyncStorage via react-native-compat).
 * - UI only observes Zustand snapshots updated from WC event listeners.
 */
import { Core } from '@walletconnect/core';
import { WalletKit, type WalletKitTypes } from '@reown/walletkit';
import { buildApprovedNamespaces, getSdkError } from '@walletconnect/utils';

import { ENV } from '@config/env';
import {
  getSupportedCaipChains,
  toSessionView,
  validateWalletConnectUri,
  WC_SUPPORTED_EVENTS,
  WC_SUPPORTED_METHODS,
  type WcSession,
  type WcSessionProposal,
  type WcSessionRequest,
  type WcSessionView,
} from '@services/walletConnect/types';
import { useWalletConnectStore } from '@shared/stores/walletConnectStore';

let walletKit: InstanceType<typeof WalletKit> | null = null;
let initPromise: Promise<InstanceType<typeof WalletKit>> | null = null;

function syncSessionsFromKit(kit: InstanceType<typeof WalletKit>) {
  const active = kit.getActiveSessions();
  const sessions: WcSessionView[] = Object.values(active).map(session =>
    toSessionView(session as WcSession),
  );
  useWalletConnectStore.getState().setSessions(sessions);
}

function attachListeners(kit: InstanceType<typeof WalletKit>) {
  const onProposal = (proposal: WcSessionProposal) => {
    useWalletConnectStore.getState().setPendingProposal(proposal);
  };

  const onRequest = (request: WcSessionRequest) => {
    useWalletConnectStore.getState().setPendingRequest(request);
  };

  const onDelete = () => {
    syncSessionsFromKit(kit);
  };

  const onProposalExpire = (event: WalletKitTypes.ProposalExpire) => {
    const pending = useWalletConnectStore.getState().pendingProposal;
    if (pending?.id === event.id) {
      useWalletConnectStore.getState().setPendingProposal(null);
      useWalletConnectStore
        .getState()
        .setError('Connection request expired. Ask the dApp to reconnect.');
    }
  };

  const onRequestExpire = (event: WalletKitTypes.SessionRequestExpire) => {
    const pending = useWalletConnectStore.getState().pendingRequest;
    if (pending?.id === event.id) {
      useWalletConnectStore.getState().setPendingRequest(null);
      useWalletConnectStore
        .getState()
        .setError('Signing request expired. Try again from the dApp.');
    }
  };

  kit.on('session_proposal', onProposal);
  kit.on('session_request', onRequest);
  kit.on('session_delete', onDelete);
  kit.on('proposal_expire', onProposalExpire);
  kit.on('session_request_expire', onRequestExpire);
}

/**
 * Initializes WalletKit once per app process and restores persisted sessions.
 * Safe to call multiple times — subsequent calls await the same promise.
 */
export async function initWalletConnect(): Promise<InstanceType<typeof WalletKit>> {
  if (walletKit) {
    return walletKit;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const projectId = ENV.WALLETCONNECT_PROJECT_ID;
    if (!projectId || projectId.includes('YOUR_')) {
      throw new Error(
        'Set WALLETCONNECT_PROJECT_ID in .env (https://cloud.reown.com)',
      );
    }

    useWalletConnectStore.getState().setStatus('connecting');

    const core = new Core({ projectId });
    const kit = await WalletKit.init({
      core,
      metadata: {
        name: 'Web3 Wallet',
        description: 'Non-custodial mobile wallet',
        url: 'https://web3wallet.app',
        icons: ['https://walletconnect.com/walletconnect-logo.png'],
      },
    });

    attachListeners(kit);
    walletKit = kit;
    syncSessionsFromKit(kit);
    useWalletConnectStore.getState().setStatus('ready');
    useWalletConnectStore.getState().setError(null);
    return kit;
  })().catch(error => {
    initPromise = null;
    walletKit = null;
    const message =
      error instanceof Error ? error.message : 'WalletConnect failed to start';
    useWalletConnectStore.getState().setStatus('error');
    useWalletConnectStore.getState().setError(message);
    throw error;
  });

  return initPromise;
}

async function getKit(): Promise<InstanceType<typeof WalletKit>> {
  return walletKit ?? initWalletConnect();
}

/**
 * Pairs with a dApp using a WalletConnect v2 URI (from QR or paste).
 * Session proposals arrive asynchronously via `session_proposal`.
 */
export async function pairWithUri(uri: string): Promise<void> {
  const uriError = validateWalletConnectUri(uri);
  if (uriError) {
    throw new Error(uriError);
  }

  const kit = await getKit();
  useWalletConnectStore.getState().setPairing(true);
  useWalletConnectStore.getState().setError(null);
  try {
    await kit.pair({ uri: uri.trim() });
  } finally {
    useWalletConnectStore.getState().setPairing(false);
  }
}

/**
 * Approves a session proposal for the active wallet address.
 * Only chains/methods we support are granted (via `buildApprovedNamespaces`).
 */
export async function approveSessionProposal(
  proposal: WcSessionProposal,
  address: string,
): Promise<void> {
  const kit = await getKit();
  const chains = getSupportedCaipChains();
  const accounts = chains.map(chain => `${chain}:${address}`);

  // Intersects dApp-required namespaces with what this wallet supports.
  const namespaces = buildApprovedNamespaces({
    proposal: proposal.params,
    supportedNamespaces: {
      eip155: {
        chains,
        methods: [...WC_SUPPORTED_METHODS],
        events: [...WC_SUPPORTED_EVENTS],
        accounts,
      },
    },
  });

  await kit.approveSession({ id: proposal.id, namespaces });
  useWalletConnectStore.getState().setPendingProposal(null);
  syncSessionsFromKit(kit);
}

/** Rejects a session proposal (user declined or unsupported chains). */
export async function rejectSessionProposal(
  proposal: WcSessionProposal,
): Promise<void> {
  const kit = await getKit();
  await kit.rejectSession({
    id: proposal.id,
    reason: getSdkError('USER_REJECTED'),
  });
  useWalletConnectStore.getState().setPendingProposal(null);
}

/** Approves a session request with a JSON-RPC result payload. */
export async function approveSessionRequest(
  request: WcSessionRequest,
  result: unknown,
): Promise<void> {
  const kit = await getKit();
  await kit.respondSessionRequest({
    topic: request.topic,
    response: {
      id: request.id,
      jsonrpc: '2.0',
      result,
    },
  });
  useWalletConnectStore.getState().setPendingRequest(null);
}

/** Rejects a session request (user decline or unsupported method). */
export async function rejectSessionRequest(
  request: WcSessionRequest,
  message = 'User rejected.',
): Promise<void> {
  const kit = await getKit();
  await kit.respondSessionRequest({
    topic: request.topic,
    response: {
      id: request.id,
      jsonrpc: '2.0',
      error: {
        code: getSdkError('USER_REJECTED').code,
        message,
      },
    },
  });
  useWalletConnectStore.getState().setPendingRequest(null);
}

/** Disconnects one session by topic. */
export async function disconnectSession(topic: string): Promise<void> {
  const kit = await getKit();
  await kit.disconnectSession({
    topic,
    reason: getSdkError('USER_DISCONNECTED'),
  });
  syncSessionsFromKit(kit);
}

/** Disconnects every active WalletConnect session. */
export async function disconnectAllSessions(): Promise<void> {
  const kit = await getKit();
  const sessions = Object.keys(kit.getActiveSessions());
  await Promise.all(
    sessions.map(topic =>
      kit.disconnectSession({
        topic,
        reason: getSdkError('USER_DISCONNECTED'),
      }),
    ),
  );
  syncSessionsFromKit(kit);
}

/** Refreshes the Zustand session list from WalletKit (e.g. after foreground). */
export async function refreshWalletConnectSessions(): Promise<void> {
  if (!walletKit) {
    return;
  }
  syncSessionsFromKit(walletKit);
}
