import { useEffect, useRef } from 'react';
import { AppState, Linking, type AppStateStatus } from 'react-native';

import { navigateToWalletConnectRequest } from '@app/navigation/navigationRef';
import {
  extractWalletConnectUri,
  initWalletConnect,
  pairWithUri,
  refreshWalletConnectSessions,
} from '@services/walletConnect';
import { useWalletConnectStore } from '@shared/stores/walletConnectStore';
import { useWalletStore } from '@shared/stores/walletStore';

/**
 * Boots WalletConnect after the wallet is unlocked, restores sessions,
 * handles wc: deep links, and routes pending proposals/requests to the UI.
 */
export function useWalletConnectBootstrap() {
  const isWalletCreated = useWalletStore(state => state.isWalletCreated);
  const isLocked = useWalletStore(state => state.isLocked);
  const pendingProposal = useWalletConnectStore(state => state.pendingProposal);
  const pendingRequest = useWalletConnectStore(state => state.pendingRequest);
  const lastOpenedId = useRef<number | null>(null);

  useEffect(() => {
    if (!isWalletCreated || isLocked) {
      return;
    }

    void initWalletConnect().catch(() => {
      // Store already holds the error for Settings UI.
    });
  }, [isWalletCreated, isLocked]);

  // Open approval UI whenever a new proposal/request arrives.
  useEffect(() => {
    const id = pendingProposal?.id ?? pendingRequest?.id ?? null;
    if (id == null || id === lastOpenedId.current) {
      return;
    }
    lastOpenedId.current = id;
    navigateToWalletConnectRequest();
  }, [pendingProposal, pendingRequest]);

  // Deep links: wc:... or web3wallet://wc?uri=...
  useEffect(() => {
    if (!isWalletCreated || isLocked) {
      return;
    }

    const handleUrl = (url: string) => {
      const uri = extractWalletConnectUri(url);
      if (!uri) {
        return;
      }
      void pairWithUri(uri).catch(() => undefined);
    };

    void Linking.getInitialURL().then(url => {
      if (url) {
        handleUrl(url);
      }
    });

    const sub = Linking.addEventListener('url', event => {
      handleUrl(event.url);
    });

    return () => sub.remove();
  }, [isWalletCreated, isLocked]);

  // Refresh session list when returning to foreground (expired sessions drop).
  useEffect(() => {
    const onChange = (state: AppStateStatus) => {
      if (state === 'active' && isWalletCreated && !isLocked) {
        void refreshWalletConnectSessions();
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [isWalletCreated, isLocked]);
}
