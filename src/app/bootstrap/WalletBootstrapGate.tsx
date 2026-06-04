import { useEffect, useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { syncWalletWithKeychain } from '@app/bootstrap/syncWalletWithKeychain';
import { useWalletHydrated } from '@app/bootstrap/useWalletHydrated';
import { AppText } from '@shared/components/ui/AppText';
import { useT } from '@shared/i18n';
import { useAppTheme } from '@shared/theme/useAppTheme';

type WalletBootstrapGateProps = PropsWithChildren;

/**
 * Shows a short loading screen while we:
 * 1) load saved wallet info from storage
 * 2) check if a private key exists in Keychain
 */
export function WalletBootstrapGate({ children }: WalletBootstrapGateProps) {
  const { t } = useT();
  const { tokens } = useAppTheme();
  const hydrated = useWalletHydrated();
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    let cancelled = false;

    void (async () => {
      await syncWalletWithKeychain();
      if (!cancelled) {
        setSynced(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  const ready = hydrated && synced;

  if (!ready) {
    return (
      <View style={[styles.loading, { backgroundColor: tokens.colors.background }]}>
        <ActivityIndicator size="large" color={tokens.colors.accent} />
        <AppText variant="body" color="textSecondary" style={styles.loadingText}>
          {t('common.loading')}
        </AppText>
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loadingText: {
    marginTop: 8,
  },
});
