import {
  createWalletClient,
  fromHex,
  hexToString,
  http,
  isAddress,
  isHex,
  type Hex,
  type TransactionRequest,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

import { getChainConfig } from '@shared/chains/config';
import { getRpcUrl } from '@shared/chains/rpc';
import type { WalletNetwork } from '@shared/chains/types';
import {
  isSupportedWcMethod,
  networkFromCaipChain,
  type WcSessionRequest,
  type WcSupportedMethod,
} from '@services/walletConnect/types';

type SignContext = {
  privateKey: string;
  /** Active wallet address (checksummed or lowercase). */
  address: string;
  /** Fallback network when the request does not specify a chain. */
  fallbackNetwork: WalletNetwork;
};

function normalizePrivateKey(privateKey: string): Hex {
  const trimmed = privateKey.trim();
  return (trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`) as Hex;
}

function walletClientFor(privateKey: string, network: WalletNetwork) {
  const account = privateKeyToAccount(normalizePrivateKey(privateKey));
  return createWalletClient({
    account,
    chain: getChainConfig(network).chain,
    transport: http(getRpcUrl(network)),
  });
}

function resolveNetwork(
  request: WcSessionRequest,
  fallback: WalletNetwork,
): WalletNetwork {
  const chainId = request.params.chainId;
  if (typeof chainId === 'string') {
    return networkFromCaipChain(chainId) ?? fallback;
  }
  return fallback;
}

/** personal_sign / eth_sign param order differs by dApp — normalize to a hex or utf8 message. */
function extractSignMessage(params: unknown[]): Hex | string {
  if (params.length < 2) {
    throw new Error('Invalid sign params');
  }
  const [first, second] = params;
  // personal_sign: [message, address] | eth_sign: [address, message]
  const message =
    typeof first === 'string' && isAddress(first) ? second : first;
  if (typeof message !== 'string') {
    throw new Error('Invalid message');
  }
  return message;
}

function parseTypedData(params: unknown[]): unknown {
  if (params.length < 2) {
    throw new Error('Invalid typed data params');
  }
  const [first, second] = params;
  const raw = typeof first === 'string' && isAddress(first) ? second : first;
  if (typeof raw === 'string') {
    return JSON.parse(raw) as unknown;
  }
  return raw;
}

function parseTxRequest(params: unknown[]): TransactionRequest {
  const tx = params[0];
  if (!tx || typeof tx !== 'object') {
    throw new Error('Invalid transaction params');
  }
  return tx as TransactionRequest;
}

/**
 * Executes a WalletConnect session request after the user approves it.
 * Private key is used only in memory for this call and is never logged.
 */
export async function executeWalletConnectRequest(
  request: WcSessionRequest,
  context: SignContext,
): Promise<unknown> {
  const method = request.params.request.method;
  if (!isSupportedWcMethod(method)) {
    throw new Error(`Unsupported method: ${method}`);
  }

  const params = request.params.request.params as unknown[];
  const network = resolveNetwork(request, context.fallbackNetwork);
  const client = walletClientFor(context.privateKey, network);
  const account = privateKeyToAccount(normalizePrivateKey(context.privateKey));

  switch (method as WcSupportedMethod) {
    case 'personal_sign':
    case 'eth_sign': {
      const message = extractSignMessage(params);
      if (typeof message === 'string' && isHex(message)) {
        try {
          const asText = hexToString(message);
          return await client.signMessage({ message: asText });
        } catch {
          return await client.signMessage({
            message: { raw: fromHex(message, 'bytes') },
          });
        }
      }
      return await client.signMessage({ message: String(message) });
    }
    case 'eth_signTypedData':
    case 'eth_signTypedData_v4': {
      const typedData = parseTypedData(params) as {
        domain: Record<string, unknown>;
        types: Record<string, Array<{ name: string; type: string }>>;
        primaryType: string;
        message: Record<string, unknown>;
      };
      // dApp typed-data shapes vary; cast once at the boundary after JSON parse.
      return await client.signTypedData({
        account: account.address,
        ...typedData,
      } as Parameters<typeof client.signTypedData>[0]);
    }
    case 'eth_sendTransaction': {
      const tx = parseTxRequest(params);
      return await client.sendTransaction({
        account,
        ...tx,
        chain: getChainConfig(network).chain,
      });
    }
    case 'wallet_switchEthereumChain':
    case 'wallet_addEthereumChain':
      // EIP-1193 success for these methods is JSON `null`.
      return null;
    default:
      throw new Error(`Unsupported method: ${method}`);
  }
}

/** Human-readable summary of a pending request for the approval UI. */
export function summarizeWalletConnectRequest(request: WcSessionRequest): {
  title: string;
  detail: string;
} {
  const method = request.params.request.method;
  const params = request.params.request.params as unknown[];

  switch (method) {
    case 'personal_sign':
    case 'eth_sign': {
      try {
        const message = extractSignMessage(params);
        const text =
          typeof message === 'string' && isHex(message)
            ? hexToString(message)
            : String(message);
        return { title: 'Sign message', detail: text.slice(0, 280) };
      } catch {
        return { title: 'Sign message', detail: 'Unable to preview message' };
      }
    }
    case 'eth_signTypedData':
    case 'eth_signTypedData_v4':
      return {
        title: 'Sign typed data (EIP-712)',
        detail: 'Review the structured data carefully before approving.',
      };
    case 'eth_sendTransaction': {
      const tx = (params[0] ?? {}) as { to?: string; value?: string };
      return {
        title: 'Send transaction',
        detail: `To: ${tx.to ?? '—'}`,
      };
    }
    case 'wallet_switchEthereumChain':
      return { title: 'Switch network', detail: 'dApp requested a network change.' };
    case 'wallet_addEthereumChain':
      return { title: 'Add network', detail: 'dApp requested to add a network.' };
    default:
      return { title: method, detail: 'Unsupported or unknown request' };
  }
}
