import {
  ACCESS_CONTROL,
  ACCESSIBLE,
  getGenericPassword,
  hasGenericPassword,
  resetGenericPassword,
  setGenericPassword,
} from 'react-native-keychain';

/** Keychain service identifier isolating this app's wallet secret from other entries. */
export const KEYCHAIN_SERVICE = 'Web3WalletPrivateKey';
export const KEYCHAIN_SERVICE_V2_PREFIX = 'Web3WalletAccountKey';

/** Username placeholder for generic password storage (the private key is stored as the password). */
const KEYCHAIN_USERNAME = 'wallet';

function writeOptionsForService(service: string) {
  return {
    service,
    accessControl: ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
    accessible: ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  } as const;
}

function readOptionsForService(service: string) {
  return {
    service,
    authenticationPrompt: {
      title: 'Authenticate to access your wallet',
    },
  } as const;
}

export function accountKeychainService(accountId: string): string {
  return `${KEYCHAIN_SERVICE_V2_PREFIX}:${accountId}`;
}

/**
 * Stores the wallet private key in the device secure enclave / Keychain.
 * Biometric or device passcode is required on read; the secret never leaves secure storage in plaintext on disk.
 */
export async function savePrivateKey(privateKey: string): Promise<void> {
  const result = await setGenericPassword(
    KEYCHAIN_USERNAME,
    privateKey,
    writeOptionsForService(KEYCHAIN_SERVICE),
  );

  if (result === false) {
    throw new Error('Failed to save private key');
  }
}

export async function savePrivateKeyForAccount(
  accountId: string,
  privateKey: string,
): Promise<void> {
  const service = accountKeychainService(accountId);
  const result = await setGenericPassword(
    KEYCHAIN_USERNAME,
    privateKey,
    writeOptionsForService(service),
  );

  if (result === false) {
    throw new Error('Failed to save private key');
  }
}

/**
 * Loads the wallet private key after the user passes biometric or passcode authentication.
 * Returns `null` when no wallet has been saved yet.
 */
export async function getPrivateKey(): Promise<string | null> {
  const credentials = await getGenericPassword(readOptionsForService(KEYCHAIN_SERVICE));

  if (credentials === false) {
    return null;
  }

  return credentials.password;
}

export async function getPrivateKeyForAccount(accountId: string): Promise<string | null> {
  const service = accountKeychainService(accountId);
  const credentials = await getGenericPassword(readOptionsForService(service));

  if (credentials === false) {
    return null;
  }

  return credentials.password;
}

/**
 * Reports whether a private key is already stored for this app.
 * Does not trigger authentication UI (uses metadata-only check).
 */
export async function hasWallet(): Promise<boolean> {
  return hasGenericPassword({ service: KEYCHAIN_SERVICE });
}

export async function hasAccountKey(accountId: string): Promise<boolean> {
  return hasGenericPassword({ service: accountKeychainService(accountId) });
}

/**
 * Removes the stored private key from the Keychain.
 * Use when resetting or replacing the wallet on this device.
 */
export async function deleteWallet(): Promise<void> {
  const deleted = await resetGenericPassword({ service: KEYCHAIN_SERVICE });

  if (!deleted) {
    throw new Error('Failed to delete private key');
  }
}

export async function deleteAccountKey(accountId: string): Promise<void> {
  const deleted = await resetGenericPassword({ service: accountKeychainService(accountId) });
  if (!deleted) {
    throw new Error('Failed to delete private key');
  }
}
