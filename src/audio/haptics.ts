/** Haptic feedback mapped to game events. Respects the Haptics setting. No-op on web. */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { getSave } from '@/store/store';

export type HapticEvent = 'tap' | 'success' | 'miss' | 'fail' | 'clear' | 'milestone' | 'warning' | 'heavy' | 'select';

export function haptic(event: HapticEvent) {
  if (Platform.OS === 'web' || !getSave().settings.haptics) return;
  // Haptics must never break a game: catch both a rejected promise and a synchronous throw
  // (for example a device without a vibrator, or the native module missing in a dev client).
  const run = (call: () => Promise<void>) => {
    try {
      call().catch(() => undefined);
    } catch {
      /* no haptics on this device */
    }
  };
  switch (event) {
    case 'tap':
    case 'select':
      run(() => Haptics.selectionAsync());
      break;
    case 'success':
      run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
      break;
    case 'heavy':
      run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
      break;
    case 'miss':
    case 'fail':
      run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
      break;
    case 'warning':
      run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
      break;
    case 'clear':
    case 'milestone':
      run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      break;
  }
}
