import type { SessionTypes, SignClientTypes } from '@walletconnect/types';

import { getChainConfig } from '@shared/chains/config';
import { SUPPORTED_NETWORKS } from '@shared/chains/types';

/** EIP-155 methods this wallet is willing to expose to dApps. */
export const WC_SUPPORTED_METHODS = [
  'personal_sign',
  'eth_sign',
  'eth_signTypedData',
  'eth_signTypedData_v4',
  'eth_sendTransaction',
  'wallet_switchEthereumChain',
  'wallet_addEthereumChain',
] as const;

export type WcSupportedMethod = (typeof WC_SUPPORTED_METHODS)[number];

export const WC_SUPPORTED_EVENTS = ['chainChanged', 'accountsChanged'] as const;

export type WcSessionProposal = SignClientTypes.EventArguments['session_proposal'];
export type WcSessionRequest = SignClientTypes.EventArguments['session_request'];
export type WcSession = SessionTypes.Struct;

/** UI-friendly snapshot of an active WalletConnect session. */
export type WcSessionView = {
  topic: string;
  name: string;
  url: string;
  icon: string | null;
  chains: string[];
  expiry: number;
};

/**
 * Builds `eip155:<chainId>` identifiers for every network this app supports.
 * WalletConnect sessions speak in CAIP-2 chain refs, not our internal network ids.
 */
export function getSupportedCaipChains(): string[] {
  return SUPPORTED_NETWORKS.map(
    network => `eip155:${getChainConfig(network).chainId}`,
  );
}

/** Maps a CAIP-2 chain id (`eip155:1`) to our internal network key when supported. */
export function networkFromCaipChain(
  caipChain: string,
): (typeof SUPPORTED_NETWORKS)[number] | null {
  const match = /^eip155:(\d+)$/.exec(caipChain);
  if (!match) {
    return null;
  }
  const chainId = Number(match[1]);
  const found = SUPPORTED_NETWORKS.find(
    network => getChainConfig(network).chainId === chainId,
  );
  return found ?? null;
}

/** True when the method string is one we explicitly support. */
export function isSupportedWcMethod(method: string): method is WcSupportedMethod {
  return (WC_SUPPORTED_METHODS as readonly string[]).includes(method);
}

/**
 * Validates a WalletConnect v2 pairing URI before calling `pair()`.
 * Rejects truncated / non-WC strings early so we never hit the relay with junk.
 */
export function validateWalletConnectUri(uri: string): string | null {
  const trimmed = uri.trim();
  if (!trimmed) {
    return 'Paste a WalletConnect URI to continue';
  }
  if (!trimmed.startsWith('wc:')) {
    return 'URI must start with wc:';
  }
  // v2 URIs include `@2` (version) and a `relay-protocol` / `symKey` query.
  if (!trimmed.includes('@')) {
    return 'Invalid WalletConnect URI (missing version)';
  }
  if (trimmed.length < 20) {
    return 'WalletConnect URI looks incomplete';
  }
  return null;
}

/** Extracts a `wc:` URI from a deep-link or raw QR payload. */
export function extractWalletConnectUri(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('wc:')) {
    return trimmed;
  }

  // Some dApps wrap the URI: myapp://wc?uri=wc%3A...
  try {
    const withProtocol = trimmed.includes('://')
      ? trimmed
      : `https://placeholder.local/${trimmed}`;
    const url = new URL(withProtocol);
    const nested = url.searchParams.get('uri');
    if (nested?.startsWith('wc:')) {
      return decodeURIComponent(nested);
    }
  } catch {
    // not a URL — ignore
  }

  const embedded = trimmed.match(/wc:[^\s]+/);
  return embedded?.[0] ?? null;
}

/** Maps a session struct into display fields for the sessions list. */
export function toSessionView(session: WcSession): WcSessionView {
  const peer = session.peer?.metadata;
  const icon = peer?.icons?.[0] ?? null;
  const eip155 = session.namespaces?.eip155;
  return {
    topic: session.topic,
    name: peer?.name || 'Unknown dApp',
    url: peer?.url || '',
    icon,
    chains: eip155?.chains ?? [],
    expiry: session.expiry,
  };
}
