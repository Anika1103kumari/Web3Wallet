import { formatEther, isAddress } from 'viem';

import {
  extractWalletConnectUri,
  validateWalletConnectUri,
} from '@services/walletConnect/types';

/** Classified QR payload after validation. */
export type QrScanResult =
  | { type: 'address'; address: string }
  | {
      type: 'payment';
      address: string;
      /** Human-readable native amount when present on the QR. */
      amountEth?: string;
      chainId?: number;
    }
  | { type: 'walletConnect'; uri: string }
  | { type: 'invalid'; error: string };

/**
 * Parses a QR string into an address, EIP-681 payment request, or WalletConnect URI.
 * Returns `invalid` with a user-facing reason when the payload cannot be used.
 */
export function parseQrPayload(raw: string): QrScanResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { type: 'invalid', error: 'Empty QR code' };
  }

  // WalletConnect first — URIs can embed other query shapes.
  const wcUri = extractWalletConnectUri(trimmed);
  if (wcUri) {
    const error = validateWalletConnectUri(wcUri);
    if (error) {
      return { type: 'invalid', error };
    }
    return { type: 'walletConnect', uri: wcUri };
  }

  // EIP-681 payment / address: ethereum:0x…@chainId?value=…
  if (/^ethereum:/i.test(trimmed)) {
    return parseEip681(trimmed);
  }

  // Bare address
  if (isAddress(trimmed)) {
    return { type: 'address', address: trimmed };
  }

  return {
    type: 'invalid',
    error: 'Not a wallet address, payment request, or WalletConnect URI',
  };
}

function parseEip681(uri: string): QrScanResult {
  try {
    // ethereum:0xReceiver@1?value=1e18
    const withoutScheme = uri.replace(/^ethereum:/i, '');
    const [pathPart, queryPart = ''] = withoutScheme.split('?');
    const [target, chainPart] = pathPart.split('@');

    // Skip ERC-20 function paths like 0xToken/transfer for this minimal scanner.
    if (target.includes('/')) {
      return {
        type: 'invalid',
        error: 'Token payment QRs are not supported yet — scan a wallet address',
      };
    }

    const address = target.replace(/^pay-/i, '');
    if (!isAddress(address)) {
      return { type: 'invalid', error: 'Invalid address in payment QR' };
    }

    const params = new URLSearchParams(queryPart);
    const valueRaw = params.get('value');
    let amountEth: string | undefined;
    if (valueRaw) {
      amountEth = valueToEth(valueRaw);
    }

    const chainId = chainPart ? Number(chainPart) : undefined;
    if (amountEth || (chainId !== undefined && !Number.isNaN(chainId))) {
      return {
        type: 'payment',
        address,
        amountEth,
        chainId: Number.isFinite(chainId) ? chainId : undefined,
      };
    }

    return { type: 'address', address };
  } catch {
    return { type: 'invalid', error: 'Could not read payment QR' };
  }
}

/** Converts EIP-681 `value` (wei integer or scientific) to an ETH decimal string. */
function valueToEth(valueRaw: string): string | undefined {
  try {
    if (/e/i.test(valueRaw)) {
      const asNumber = Number(valueRaw);
      if (!Number.isFinite(asNumber) || asNumber < 0) {
        return undefined;
      }
      return formatEther(BigInt(Math.trunc(asNumber)));
    }
    if (!/^\d+$/.test(valueRaw)) {
      return undefined;
    }
    return formatEther(BigInt(valueRaw));
  } catch {
    return undefined;
  }
}
