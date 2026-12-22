/**
 * Vibration, by what happened. Respects the Haptics setting; does nothing on the web.
 *
 * Menus use Android's own touch tick, so they match the phone and its system setting. Game
 * events drive the motor, each at its own strength: expo-haptics plays its "selection" and
 * "light" kinds as the same faint buzz, so a good hit must be stronger than either.
 */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { getSave } from '@/store/store';

const { ImpactFeedbackStyle: Impact, NotificationFeedbackType: Notice } = Haptics;
const impact = (style: Haptics.ImpactFeedbackStyle) => () => Haptics.impactAsync(style);
const notice = (type: Haptics.NotificationFeedbackType) => () => Haptics.notificationAsync(type);

const PATTERNS = {
  /** A button or switch. */
  tap: () => (Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Virtual_Key) : Haptics.selectionAsync()),
  /** A hit at the very edge of the window. */
  close: impact(Impact.Light),
  hit: impact(Impact.Rigid),
  /** Every tenth hit in a row, a revive, a new tier. */
  streak: impact(Impact.Heavy),
  fail: notice(Notice.Error),
  /** A level or milestone cleared. */
  clear: notice(Notice.Success),
};

export type HapticEvent = keyof typeof PATTERNS;

export function haptic(event: HapticEvent) {
  if (Platform.OS === 'web' || !getSave().settings.haptics) return;
  // A phone without a motor may reject, or throw at once. Neither may break a game.
  try {
    PATTERNS[event]().catch(() => undefined);
  } catch {
    /* no haptics on this device */
  }
}
