/**
 * In-game HUD: one dark plate at the top, so it reads the same on every world and the
 * bottom of the screen stays free for play. Pause · level, title and rule · count, then a
 * thick progress bar with the streak at its end.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { withTiming } from 'react-native-reanimated';
import { ease, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import type { GameDef } from '@/games/kit/types';
import { useScreen, Zoom } from '@/stage/zoom';
import { fonts, palette, type TierTheme } from '@/theme/tokens';
import { IconButton } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { AppText } from '@/ui/Text';

/** A plain number: a worklet must not capture the MOTION object (src/anim/worklets.ts). */
const BAR_MS = MOTION.quickMs;
const BAR_EASE = ease.enter;

export const PROGRESS = '#FFE066';

export function Hud({ level, theme, def, progress, target, streak = 0, onPause, height }: {
  level: number; theme: TierTheme; def: GameDef; progress: number; target: number; streak?: number; onPause: () => void; height: number;
}) {
  const k = Math.min(1, progress / Math.max(1, target));
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: withTiming(Math.max(0.001, k), { duration: BAR_MS, easing: BAR_EASE }) }] }));
  return (
    <Zoom height={height}>
      <Plate>
        <View style={styles.row}>
          <IconButton icon="pause" label="Pause" onPress={onPause} size={44} />
          <View style={{ flex: 1 }}>
            <Words level={level} theme={theme} def={def} />
          </View>
          <View accessible accessibilityLabel={`Progress ${progress} of ${target}`}>
            <AppText style={styles.count}>
              {progress}
              <AppText style={styles.of} color={palette.textDim}>/{target}</AppText>
            </AppText>
          </View>
        </View>
        <View style={styles.barRow}>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, fill]} />
          </View>
          <Streak n={streak} />
        </View>
      </Plate>
    </Zoom>
  );
}

/** Phones wrap the rule over two lines; anything wider has room for one line in a bigger size. */
const WIDE = 500;

function Words({ level, theme, def }: { level: number; theme: TierTheme; def: GameDef }) {
  const wide = useScreen().width >= WIDE;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <View style={[styles.level, { backgroundColor: theme.primary }]}>
          <AppText style={styles.levelText} color={theme.onPrimary}>{level}</AppText>
        </View>
        <AppText numberOfLines={1} style={[styles.title, wide && styles.titleWide]}>{def.title}</AppText>
      </View>
      <AppText numberOfLines={wide ? 1 : 2} style={[styles.rule, wide && styles.ruleWide]}>{def.rule}</AppText>
    </>
  );
}

function Plate({ children }: { children: ReactNode }) {
  const { insets } = useScreen();
  return (
    <View style={{ paddingTop: insets.top + 4, paddingLeft: insets.left + 8, paddingRight: insets.right + 8 }}>
      <View style={styles.plate}>{children}</View>
    </View>
  );
}

/** The run streak. Appears at 3 and heats up. It counts across levels and resets on a mistake. */
function Streak({ n }: { n: number }) {
  const show = n >= 3;
  const vis = useAnimatedStyle(() => ({ opacity: withTiming(show ? 1 : 0, { duration: BAR_MS, easing: BAR_EASE }) }));
  const hot = n >= 20 ? '#FFFFFF' : n >= 10 ? '#FFB84D' : '#FF8A5C';
  return (
    <Animated.View style={[styles.streak, vis]} accessible={show} accessibilityLabel={`Streak ${n}`}>
      <Icon name="bolt" size={13} color={hot} />
      <AppText style={{ fontFamily: fonts.monoBold, fontSize: 14, lineHeight: 16 }} color={hot}>{n}</AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  plate: { borderRadius: 20, backgroundColor: 'rgba(16,12,40,0.66)', paddingHorizontal: 8, paddingTop: 7, paddingBottom: 8, gap: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50 },
  level: { minWidth: 24, height: 20, borderRadius: 7, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  levelText: { fontFamily: fonts.monoBold, fontSize: 13, lineHeight: 16 },
  title: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 20, flexShrink: 1 },
  rule: { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 15 },
  titleWide: { fontSize: 18, lineHeight: 23 },
  ruleWide: { fontSize: 16.5, lineHeight: 22 },
  count: { fontFamily: fonts.monoBold, fontSize: 22, lineHeight: 26 },
  of: { fontFamily: fonts.monoBold, fontSize: 14 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' },
  fill: { height: 10, width: '100%', borderRadius: 5, backgroundColor: PROGRESS, transformOrigin: 'left' },
  streak: { width: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
});
