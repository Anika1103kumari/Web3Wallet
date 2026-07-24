import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useWalletStore } from '@shared/stores/walletStore';
import { consumeSkipNextAppLock } from '@shared/utils/appLockBypass';

/**
 * Locks the wallet when the app goes to the background.
 * User must unlock again with Face ID / fingerprint when they return.
 */
export function useAppLock(): void {
  const lock = useWalletStore(state => state.lock);
  const isWalletCreated = useWalletStore(state => state.isWalletCreated);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    if (!isWalletCreated) {
      return;
    }

    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const wasActive = appState.current === 'active';
        const goingToBackground =
          nextState === 'background' || nextState === 'inactive';

        if (wasActive && goingToBackground) {
          // e.g. Open Settings for camera — don't lock over the permission flow
          if (!consumeSkipNextAppLock()) {
            lock();
          }
        }

        appState.current = nextState;
      },
    );

    return () => subscription.remove();
  }, [isWalletCreated, lock]);
}
