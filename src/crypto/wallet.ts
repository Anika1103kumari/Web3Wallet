import { HDKey } from '@scure/bip32';
import * as bip39 from 'bip39';
import { bytesToHex, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

import { DERIVATION_PATH } from '@config/env';

/** Ethereum account derived from a BIP-39 mnemonic at the standard first account path. */
export type MnemonicWallet = {
  address: string;
  privateKey: string;
};

function normalizePrivateKey(privateKey: string): Hex {
  const trimmed = privateKey.trim();
  return (trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`) as Hex;
}

function derivePrivateKeyFromMnemonic(mnemonic: string): Hex {
  const seed = bip39.mnemonicToSeedSync(mnemonic.trim());
  const hd = HDKey.fromMasterSeed(seed);
  const child = hd.derive(DERIVATION_PATH);
  if (!child.privateKey) {
    throw new Error('Failed to derive private key from mnemonic');
  }
  return bytesToHex(child.privateKey);
}

/**
 * Creates a new 12-word BIP-39 mnemonic from cryptographically secure random entropy.
 * Twelve words correspond to 128 bits of entropy, which is the usual default for mobile wallets.
 */
export function generateMnemonic(): string {
  return bip39.generateMnemonic();
}

/**
 * Checks whether a phrase is a valid BIP-39 mnemonic (correct word list and checksum).
 * Use this before persisting or deriving keys so corrupt input is rejected early.
 */
export function validateMnemonic(mnemonic: string): boolean {
  return bip39.validateMnemonic(mnemonic.trim());
}

/**
 * Derives the first Ethereum account from a mnemonic using the standard BIP-44 path
 * for coin type 60 (`m/44'/60'/0'/0/0`). The same phrase and path always yield the same
 * address and private key, which is required for wallet restore and backup flows.
 */
export function walletFromMnemonic(mnemonic: string): MnemonicWallet {
  const normalized = mnemonic.trim();
  if (!bip39.validateMnemonic(normalized)) {
    throw new Error('Invalid BIP-39 mnemonic');
  }

  const privateKey = derivePrivateKeyFromMnemonic(normalized);
  const account = privateKeyToAccount(privateKey);
  return {
    address: account.address,
    privateKey,
  };
}

/**
 * Recovers the checksummed EIP-55 Ethereum address for an existing secp256k1 private key.
 * Helpful when you already store the key (e.g. in Keychain) and only need the public address.
 */
export function getAddressFromPrivateKey(privateKey: string): string {
  return privateKeyToAccount(normalizePrivateKey(privateKey)).address;
}
