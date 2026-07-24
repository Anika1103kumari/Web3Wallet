import { useCallback, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Camera, CameraType } from 'react-native-camera-kit';

import type { HomeStackParamList } from '@app/navigation/types';
import { pairWithUri } from '@services/walletConnect';
import { AppText, Button, FlowScreen, SurfaceCard } from '@shared/components/ui';
import {
  getCameraPermissionStatus,
  openAppSettings,
} from '@shared/utils/cameraPermission';
import { parseQrPayload } from '@shared/utils/qrPayload';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Route = RouteProp<HomeStackParamList, 'ScanQr'>;
type Navigation = NativeStackNavigationProp<HomeStackParamList, 'ScanQr'>;

/**
 * Shared QR scanner: wallet address, EIP-681 payment request, or WalletConnect URI.
 * `purpose` limits which payloads are accepted when opened from a specific flow.
 */
export function ScanQr() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<Route>();
  const purpose = route.params?.purpose ?? 'any';
  const { tokens } = useAppTheme();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const handledRef = useRef<string | null>(null);

  const requestPermission = useCallback(async () => {
    const status = await getCameraPermissionStatus();
    setHasPermission(status === 'granted');
    if (status === 'blocked') {
      Alert.alert(
        'Camera permission',
        'Camera is blocked. Enable it in system settings, then try again.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open settings', onPress: openAppSettings },
        ],
      );
    }
  }, []);

  const handleCode = useCallback(
    async (raw: string) => {
      if (busy || handledRef.current === raw) {
        return;
      }

      const result = parseQrPayload(raw);
      if (result.type === 'invalid') {
        handledRef.current = raw;
        Alert.alert('Invalid QR', result.error, [
          { text: 'OK', onPress: () => { handledRef.current = null; } },
        ]);
        return;
      }

      if (purpose === 'send' || purpose === 'sendToken') {
        if (result.type === 'walletConnect') {
          handledRef.current = raw;
          Alert.alert(
            'WalletConnect QR',
            'Open WalletConnect from Settings to pair with a dApp.',
            [{ text: 'OK', onPress: () => { handledRef.current = null; } }],
          );
          return;
        }
      }

      if (purpose === 'walletConnect' && result.type !== 'walletConnect') {
        handledRef.current = raw;
        Alert.alert(
          'Not a WalletConnect QR',
          'Scan a WalletConnect pairing QR from the dApp.',
          [{ text: 'OK', onPress: () => { handledRef.current = null; } }],
        );
        return;
      }

      handledRef.current = raw;
      setBusy(true);

      try {
        if (result.type === 'walletConnect') {
          await pairWithUri(result.uri);
          Alert.alert(
            'Pairing started',
            'Approve the connection request when it appears.',
            [
              {
                text: 'OK',
                onPress: () => navigation.getParent()?.navigate('Settings', {
                  screen: 'WalletConnect',
                }),
              },
            ],
          );
          return;
        }

        if (purpose === 'sendToken') {
          // merge: true keeps existing token fields; only scannedAddress is new
          navigation.navigate({
            name: 'SendToken',
            params: {
              scannedAddress: result.address,
            } as HomeStackParamList['SendToken'],
            merge: true,
          });
          return;
        }

        // send | any → fill Send (payment includes optional amount)
        navigation.navigate({
          name: 'Send',
          params: {
            toAddress: result.address,
            amountEth:
              result.type === 'payment' ? result.amountEth : undefined,
          },
          merge: true,
        });
      } catch (err) {
        handledRef.current = null;
        Alert.alert(
          'Scan failed',
          err instanceof Error ? err.message : 'Could not use this QR code',
        );
      } finally {
        setBusy(false);
      }
    },
    [busy, navigation, purpose],
  );

  const subtitle =
    purpose === 'walletConnect'
      ? 'Scan a WalletConnect pairing QR'
      : purpose === 'sendToken'
        ? 'Scan a wallet address'
        : 'Address, payment request, or WalletConnect';

  return (
    <FlowScreen title="Scan QR" subtitle={subtitle}>
      {hasPermission === false ? (
        <SurfaceCard style={styles.centerCard}>
          <AppText variant="body" color="textOnSheet" align="center">
            Camera permission is required
          </AppText>
          <Button label="Allow camera" variant="primary" onPress={() => void requestPermission()} />
        </SurfaceCard>
      ) : hasPermission === null ? (
        <SurfaceCard style={styles.centerCard}>
          <AppText variant="bodySmall" color="textMutedOnSheet" align="center">
            We need the camera to read QR codes.
          </AppText>
          <Button
            label="Continue"
            variant="primary"
            onPress={() => void requestPermission()}
          />
        </SurfaceCard>
      ) : (
        <SurfaceCard style={styles.cameraCard}>
          <View style={styles.cameraWrap}>
            <Camera
              style={StyleSheet.absoluteFill}
              cameraType={CameraType.Back}
              scanBarcode
              showFrame
              laserColor={tokens.colors.accent}
              frameColor={tokens.colors.accent}
              onReadCode={event => {
                const value = event.nativeEvent.codeStringValue;
                if (value) {
                  void handleCode(value);
                }
              }}
            />
          </View>
          <AppText variant="caption" color="textMutedOnSheet" align="center">
            {busy ? 'Processing…' : 'Align the QR code inside the frame'}
          </AppText>
        </SurfaceCard>
      )}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  centerCard: {
    gap: spacing.md,
    alignItems: 'center',
  },
  cameraCard: {
    overflow: 'hidden',
  },
  cameraWrap: {
    height: 320,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
});
