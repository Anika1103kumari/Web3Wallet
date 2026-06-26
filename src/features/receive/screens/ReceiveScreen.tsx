import { Alert, StyleSheet, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import QRCode from 'react-native-qrcode-svg';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

import { AppText, Button, FlowScreen, SurfaceCard } from '@shared/components/ui';
import { getChainConfig } from '@shared/chains/config';
import { useActiveAccount } from '@shared/stores/accountsStore';
import { useWalletStore } from '@shared/stores/walletStore';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

const HAPTIC_OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
} as const;

export function ReceiveScreen() {
  const { tokens } = useAppTheme();
  const active = useActiveAccount();
  const address = active?.address ?? null;
  const network = useWalletStore(state => state.network);
  const chain = getChainConfig(network);
  const networkLabel = chain.label;
  const nativeSymbol = chain.nativeSymbol;

  const handleCopyAddress = () => {
    if (!address) {
      return;
    }
    Clipboard.setString(address);
    ReactNativeHapticFeedback.trigger('impactLight', HAPTIC_OPTIONS);
    Alert.alert('Copied', 'Wallet address copied to clipboard.');
  };

  if (!address) {
    return (
      <FlowScreen title="Receive" subtitle="Deposit address">
        <AppText variant="body" color="textSecondaryOnSheet">
          No wallet address available.
        </AppText>
      </FlowScreen>
    );
  }

  return (
    <FlowScreen
      title="Receive"
      subtitle={`Your ${networkLabel} address`}
      footer={
        <Button label="Copy address" variant="primary" onPress={handleCopyAddress} />
      }
      bottomSlot={
        <AppText variant="caption" color="textMutedOnSheet" align="center">
          Only send {nativeSymbol} on {networkLabel}. Other assets may be lost.
        </AppText>
      }>
      <SurfaceCard style={styles.qrCard}>
        <AppText variant="caption" color="textMutedOnSheet" align="center">
          Scan to send {nativeSymbol} to this wallet
        </AppText>
        <View
          style={[
            styles.qrFrame,
            {
              backgroundColor: tokens.colors.inputBg,
              borderColor: tokens.colors.cardBorder,
            },
          ]}>
          <QRCode
            value={address}
            size={200}
            backgroundColor={tokens.colors.inputBg}
            color={tokens.colors.textOnSheet}
          />
        </View>
        <AppText variant="caption" color="textOnSheet" mono align="center" selectable>
          {address}
        </AppText>
      </SurfaceCard>
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  qrCard: {
    alignItems: 'center',
    gap: spacing.base,
  },
  qrFrame: {
    padding: spacing.lg,
    borderRadius: 20,
    borderWidth: 1,
  },
});
