/** Haptic feedback mapped to game events. Respects the Haptics setting. No-op on web. */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { getSave } from '@/store/store';

export type HapticEvent = 'tap' | 'success' | 'miss' | 'fail' | 'clear' | 'milestone' | 'warning' | 'heavy' | 'select';

export function haptic(event: HapticEvent) {
  if (Platform.OS === 'web' || !getSave().settings.haptics) return;
  const run = (p: Promise<void>) => p.catch(() => undefined);
  switch (event) {
    case 'tap':
    case 'select':
      void run(Haptics.selectionAsync());
      break;
    case 'success':
      void run(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
      break;
    case 'heavy':
      void run(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
      break;
    case 'miss':
    case 'fail':
      void run(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
      break;
    case 'warning':
      void run(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
      break;
    case 'clear':
    case 'milestone':
      void run(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
      break;
  }
}
