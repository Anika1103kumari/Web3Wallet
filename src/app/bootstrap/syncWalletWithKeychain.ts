import { hasWallet } from '@services/keychain';
import { useWalletStore } from '@shared/stores/walletStore';

/**
 * Makes sure app state matches the device Keychain.
 * - Keychain has key + we have address → user stays logged in (will see lock screen).
 * - Keychain empty but app thinks wallet exists → reset app wallet state.
 */
export async function syncWalletWithKeychain(): Promise<void> {
  const keychainHasWallet = await hasWallet();
  const { address, isWalletCreated, setIsWalletCreated, clearWallet } =
    useWalletStore.getState();

  if (keychainHasWallet && address) {
    if (!isWalletCreated) {
      setIsWalletCreated(true);
    }
    return;
  }

  if (!keychainHasWallet && isWalletCreated) {
    clearWallet();
  }
}
