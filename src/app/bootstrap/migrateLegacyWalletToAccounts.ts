import { getAddressFromPrivateKey } from '@crypto/wallet';
import { savePrivateKeyForAccount, hasWallet, getPrivateKey } from '@services/keychain';
import { createAccountId, useAccountsStore } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';

/**
 * Legacy → V2 migration strategy (non-destructive):
 *
 * - Old app stored exactly one private key under a fixed service (`KEYCHAIN_SERVICE`).
 * - New app stores per-account keys under `Web3WalletAccountKey:<accountId>`.
 *
 * We avoid prompting for biometrics at bootstrap time.
 * So we only create metadata when we already have an address, and we only copy the key
 * after we successfully read it during an unlock (which already prompts the user).
 */

export async function migrateLegacyMetadataIfPossible(): Promise<void> {
  const legacyExists = await hasWallet();
  if (!legacyExists) return;

  const { accounts } = useAccountsStore.getState();
  if (accounts.length > 0) return;

  const { address, setAddress, setIsWalletCreated } = useWalletStore.getState();
  if (!address) {
    // No safe way to derive address without prompting; defer until unlock.
    setIsWalletCreated(true);
    return;
  }

  const id = createAccountId('acc');
  useAccountsStore.getState().addAccount({
    id,
    address,
    type: 'privateKey',
    createdAt: Date.now(),
    label: 'Wallet 1',
  });
  useAccountsStore.getState().setActiveAccountId(id);
  setAddress(address);
  setIsWalletCreated(true);
}

export async function ensureLegacyKeyCopiedToActiveAccount(): Promise<void> {
  const state = useAccountsStore.getState();
  const active = state.activeAccountId
    ? state.accounts.find(a => a.id === state.activeAccountId) ?? null
    : null;

  if (!active) {
    return;
  }

  // Read legacy key (this is called from unlock flow; prompt is acceptable here).
  const legacyKey = await getPrivateKey();
  if (!legacyKey) {
    return;
  }

  // If metadata had no address, hydrate it now.
  const derivedAddress = getAddressFromPrivateKey(legacyKey);
  if (!active.address) {
    // (Not expected today since address is required for WalletAccount type, but kept for safety.)
  }
  if (active.address.toLowerCase() !== derivedAddress.toLowerCase()) {
    throw new Error('Keychain key does not match active account');
  }

  await savePrivateKeyForAccount(active.id, legacyKey);
}

export function ensureAccountMetadataForLegacyKey(privateKey: string): string {
  const derivedAddress = getAddressFromPrivateKey(privateKey);
  const wallet = useWalletStore.getState();
  const accounts = useAccountsStore.getState();

  // If we already have an account for this address, activate it.
  const existing = accounts.accounts.find(
    a => a.address.toLowerCase() === derivedAddress.toLowerCase(),
  );
  if (existing) {
    accounts.setActiveAccountId(existing.id);
    wallet.setAddress(existing.address);
    wallet.setIsWalletCreated(true);
    return existing.id;
  }

  const id = createAccountId('acc');
  accounts.addAccount({
    id,
    address: derivedAddress,
    type: 'privateKey',
    createdAt: Date.now(),
    label: 'Wallet 1',
  });
  accounts.setActiveAccountId(id);
  wallet.setAddress(derivedAddress);
  wallet.setIsWalletCreated(true);
  return id;
}

