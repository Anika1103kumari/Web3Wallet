import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Camera, CameraType } from 'react-native-camera-kit';

import type { SettingsStackParamList } from '@app/navigation/types';
import {
  extractWalletConnectUri,
  initWalletConnect,
  pairWithUri,
  validateWalletConnectUri,
} from '@services/walletConnect';
import {
  AppText,
  Button,
  FlowScreen,
  SurfaceCard,
  TextField,
} from '@shared/components/ui';
import { useWalletConnectStore } from '@shared/stores/walletConnectStore';
import {
  getCameraPermissionStatus,
  openAppSettings,
} from '@shared/utils/cameraPermission';
import { spacing } from '@shared/theme/tokens';
import { useAppTheme } from '@shared/theme/useAppTheme';

type Navigation = NativeStackNavigationProp<
  SettingsStackParamList,
  'WalletConnectPair'
>;

type Mode = 'uri' | 'qr';

export function WalletConnectPair() {
  const navigation = useNavigation<Navigation>();
  const { tokens } = useAppTheme();
  const pairing = useWalletConnectStore(state => state.pairing);
  const [mode, setMode] = useState<Mode>('uri');
  const [uri, setUri] = useState('');
  const [uriError, setUriError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    void initWalletConnect().catch(() => undefined);
  }, []);

  const handlePair = useCallback(
    async (raw: string) => {
      const extracted = extractWalletConnectUri(raw) ?? raw.trim();
      const error = validateWalletConnectUri(extracted);
      if (error) {
        setUriError(error);
        return;
      }
      if (handledRef.current === extracted) {
        return;
      }
      handledRef.current = extracted;
      setBusy(true);
      setUriError(undefined);
      try {
        await pairWithUri(extracted);
        Alert.alert(
          'Pairing started',
          'Approve the connection request when it appears.',
          [{ text: 'OK', onPress: () => navigation.goBack() }],
        );
      } catch (err) {
        handledRef.current = null;
        const message =
          err instanceof Error ? err.message : 'Could not pair with dApp';
        setUriError(message);
        Alert.alert('Pairing failed', message);
      } finally {
        setBusy(false);
      }
    },
    [navigation],
  );

  const handlePaste = async () => {
    const text = await Clipboard.getString();
    if (!text) {
      Alert.alert('Clipboard empty', 'Copy a wc: URI first.');
      return;
    }
    setUri(text);
    setUriError(undefined);
  };

  const openQrMode = async () => {
    const status = await getCameraPermissionStatus();
    setHasCameraPermission(status === 'granted');
    if (status !== 'granted') {
      Alert.alert(
        'Camera permission',
        status === 'blocked'
          ? 'Camera is blocked. Enable it in system settings, then try again.'
          : 'Allow camera access to scan WalletConnect QR codes.',
        status === 'blocked'
          ? [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open settings', onPress: () => openAppSettings() },
            ]
          : [{ text: 'OK' }],
      );
      return;
    }
    setMode('qr');
  };

  return (
    <FlowScreen
      title="Pair dApp"
      subtitle="QR code or WalletConnect URI"
      footer={
        mode === 'uri' ? (
          <Button
            label="Connect"
            variant="primary"
            loading={busy || pairing}
            disabled={!uri.trim()}
            onPress={() => void handlePair(uri)}
          />
        ) : null
      }>
      <View style={styles.modeRow}>
        <Pressable
          onPress={() => setMode('uri')}
          style={[
            styles.modeChip,
            {
              backgroundColor:
                mode === 'uri' ? tokens.colors.accent : tokens.colors.surface,
              borderColor: tokens.colors.cardBorder,
            },
          ]}>
          <AppText
            variant="caption"
            weight="bold"
            style={{
              color:
                mode === 'uri'
                  ? tokens.colors.accentOnPrimary
                  : tokens.colors.textOnSheet,
            }}>
            Paste URI
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => void openQrMode()}
          style={[
            styles.modeChip,
            {
              backgroundColor:
                mode === 'qr' ? tokens.colors.accent : tokens.colors.surface,
              borderColor: tokens.colors.cardBorder,
            },
          ]}>
          <AppText
            variant="caption"
            weight="bold"
            style={{
              color:
                mode === 'qr'
                  ? tokens.colors.accentOnPrimary
                  : tokens.colors.textOnSheet,
            }}>
            Scan QR
          </AppText>
        </Pressable>
      </View>

      {mode === 'uri' ? (
        <SurfaceCard>
          <TextField
            label="WalletConnect URI"
            placeholder="wc:…"
            autoCapitalize="none"
            autoCorrect={false}
            multiline
            value={uri}
            error={uriError}
            hint="Copy the URI from the dApp or scan its QR"
            style={styles.uriInput}
            textAlignVertical="top"
            onChangeText={text => {
              setUri(text);
              setUriError(undefined);
              handledRef.current = null;
            }}
          />
          <Button
            label="Paste from clipboard"
            variant="secondary"
            onPress={() => void handlePaste()}
          />
        </SurfaceCard>
      ) : (
        <SurfaceCard style={styles.cameraCard}>
          {!hasCameraPermission ? (
            <AppText variant="bodySmall" color="textMutedOnSheet" align="center">
              Camera permission is required to scan QR codes.
            </AppText>
          ) : (
            <>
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
                    if (!value || busy || pairing) {
                      return;
                    }
                    void handlePair(value);
                  }}
                />
              </View>
              <AppText variant="caption" color="textMutedOnSheet" align="center">
                Point your camera at the dApp WalletConnect QR
              </AppText>
              {busy || pairing ? (
                <AppText variant="caption" color="accent" align="center">
                  Pairing…
                </AppText>
              ) : null}
            </>
          )}
        </SurfaceCard>
      )}
    </FlowScreen>
  );
}

const styles = StyleSheet.create({
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  modeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  uriInput: {
    minHeight: 96,
    paddingTop: 14,
  },
  cameraCard: {
    overflow: 'hidden',
  },
  cameraWrap: {
    height: 280,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
});
