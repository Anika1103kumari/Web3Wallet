import { hasWallet } from '@services/keychain';
import { migrateLegacyMetadataIfPossible } from '@app/bootstrap/migrateLegacyWalletToAccounts';
import { useAccountsStore } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';

function syncActiveAccountAddress(): void {
  const { activeAccountId, accounts } = useAccountsStore.getState();
  if (!activeAccountId) {
    return;
  }
  const active = accounts.find(a => a.id === activeAccountId);
  if (active) {
    useWalletStore.getState().setAddress(active.address);
  }
}

/**
 * Makes sure app state matches the device Keychain.
 * - Keychain has key + we have address → user stays logged in (will see lock screen).
 * - Keychain empty but app thinks wallet exists → reset app wallet state.
 */
export async function syncWalletWithKeychain(): Promise<void> {
  await migrateLegacyMetadataIfPossible();
  syncActiveAccountAddress();

  const keychainHasWallet = await hasWallet();
  const { address, isWalletCreated, setIsWalletCreated, clearWallet } = useWalletStore.getState();
  const { accounts, clearAccounts } = useAccountsStore.getState();

  if (keychainHasWallet && address) {
    if (!isWalletCreated) {
      setIsWalletCreated(true);
    }
    return;
  }

  if (!keychainHasWallet && isWalletCreated) {
    clearWallet();
    if (accounts.length > 0) {
      clearAccounts();
    }
  }
}
