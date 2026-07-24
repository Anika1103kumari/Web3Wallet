import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { skipNextAppLock } from '@shared/utils/appLockBypass';

export type CameraPermissionResult = 'granted' | 'denied' | 'blocked';

/**
 * Requests camera access when needed (Android).
 * iOS prompts via Info.plist when the camera view mounts.
 */
export async function ensureCameraPermission(): Promise<boolean> {
  const status = await getCameraPermissionStatus();
  return status === 'granted';
}

/** Android-only status used to choose Try again vs Open settings. */
export async function getCameraPermissionStatus(): Promise<CameraPermissionResult> {
  if (Platform.OS !== 'android') {
    return 'granted';
  }

  const permission = PermissionsAndroid.PERMISSIONS.CAMERA;

  try {
    if (await PermissionsAndroid.check(permission)) {
      return 'granted';
    }

    const result = await PermissionsAndroid.request(permission, {
      title: 'Camera permission',
      message: 'Allow camera access to scan QR codes.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    });

    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return 'granted';
    }

    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      return 'blocked';
    }

    return 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Opens system app settings. Skips the next background lock so returning
 * from Settings does not strand the user on the unlock screen.
 */
export function openAppSettings(): void {
  skipNextAppLock();
  void Linking.openSettings();
}
