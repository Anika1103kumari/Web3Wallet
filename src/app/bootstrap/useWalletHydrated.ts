import { useEffect, useState } from 'react';

import { useWalletStore } from '@shared/stores/walletStore';

/** Waits until wallet settings are loaded from AsyncStorage. */
export function useWalletHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() =>
    useWalletStore.persist.hasHydrated(),
  );

  useEffect(() => {
    if (useWalletStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }

    const unsubscribe = useWalletStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });

    return unsubscribe;
  }, []);

  return hydrated;
}
