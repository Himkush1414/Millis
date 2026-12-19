/**
 * In-game HUD, all at the top so the bottom of the screen is free for play:
 * pause · level and game title with its rule · reactions so far, then a progress line.
 */
import { StyleSheet, View } from 'react-native';
import Animated, { withTiming } from 'react-native-reanimated';
import { easeOut } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import type { TierInfo } from '@/engine/tiers';
import type { GameDef } from '@/games/kit/types';
import { fonts, palette, withAlpha, type TierTheme } from '@/theme/tokens';
import { IconButton } from '@/ui/Button';
import { AppText } from '@/ui/Text';

export function Hud({ level, theme, def, progress, target, streak = 0, onPause, height, top }: {
  level: number; tier: TierInfo; theme: TierTheme; def: GameDef; progress: number; target: number; streak?: number; onPause: () => void; height: number; top: number;
}) {
  const k = Math.min(1, progress / Math.max(1, target));
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: withTiming(Math.max(0.001, k), { duration: 200, easing: easeOut }) }] }));
  return (
    <View style={[styles.hud, { height, paddingTop: top }]}>
      <View style={styles.row}>
        <IconButton icon="pause" label="Pause" onPress={onPause} size={44} />
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <AppText numberOfLines={1} style={{ fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 20 }}>
            <AppText style={{ fontFamily: fonts.monoBold, fontSize: 14 }} color={theme.primary}>{level} </AppText>
            {def.title}
          </AppText>
          <AppText variant="caption" color={palette.textDim} numberOfLines={1} style={{ fontFamily: fonts.body }}>
            {def.rule}
          </AppText>
        </View>
        <StreakChip n={streak} color={theme.primary} />
        <View accessible accessibilityLabel={`Progress ${progress} of ${target}`}>
          <AppText style={{ fontFamily: fonts.monoBold, fontSize: 18 }}>
            {progress}
            <AppText variant="mono" color={palette.textMute}>/{target}</AppText>
          </AppText>
        </View>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: theme.primary }, fill]} />
      </View>
    </View>
  );
}

/**
 * The run streak. It appears at 3, fills toward each next 5, and warms from the tier colour
 * to white-hot as it grows. It counts across levels and resets on a mistake.
 */
function StreakChip({ n, color }: { n: number; color: string }) {
  const k = n > 0 && n % 5 === 0 ? 1 : (n % 5) / 5;
  const show = n >= 3;
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: withTiming(Math.max(0.001, k), { duration: 160, easing: easeOut }) }] }));
  const vis = useAnimatedStyle(() => ({ opacity: withTiming(show ? 1 : 0, { duration: 180, easing: easeOut }) }));
  const hot = n >= 20 ? palette.white : n >= 10 ? '#FFE37A' : color;
  return (
    <Animated.View style={[styles.streak, { borderColor: withAlpha(hot, 0.45) }, vis]} accessible={show} accessibilityLabel={`Streak ${n}`}>
      <AppText style={{ fontFamily: fonts.monoBold, fontSize: 14, lineHeight: 16 }} color={hot}>×{n}</AppText>
      <View style={styles.streakTrack}>
        <Animated.View style={[styles.streakFill, { backgroundColor: hot }, fill]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  streak: { marginRight: 12, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 5, borderRadius: 8, borderWidth: 1, alignItems: 'center', gap: 3, minWidth: 44 },
  streakTrack: { width: 30, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  streakFill: { width: 30, height: 3, transformOrigin: 'left' },
  hud: { paddingHorizontal: 16, justifyContent: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  track: { height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fill: { height: 3, width: '100%', transformOrigin: 'left' },
});
