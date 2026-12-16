/** Phones stay portrait; tablets and desktops may rotate (letterboxed stage). */
import * as ScreenOrientation from 'expo-screen-orientation';
import { Dimensions, Platform } from 'react-native';

export async function applyOrientationPolicy(): Promise<void> {
  if (Platform.OS === 'web') return;
  const { width, height } = Dimensions.get('screen');
  try {
    if (Math.min(width, height) < 600) await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    else await ScreenOrientation.unlockAsync();
  } catch {
    /* orientation APIs can be unavailable on some devices; layout still adapts */
  }
}
