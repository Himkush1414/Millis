/**
 * In-game HUD: one dark plate at the top, so it reads the same on every world and the
 * bottom of the screen stays free for play. Pause · level, title and rule · a count to read at a
 * glance, then one tick per hit (src/ui/Progress.tsx). The rule leaves after two hits and waits in
 * the pause card; the streak takes its place.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { withTiming } from 'react-native-reanimated';
import { ease, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import type { GameDef } from '@/games/kit/types';
import { useScreen, Zoom } from '@/stage/zoom';
import { fonts, numeral, palette, type TierTheme } from '@/theme/tokens';
import { IconButton } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { Hits } from '@/ui/Progress';
import { AppText } from '@/ui/Text';

/** A plain number: a worklet must not capture the MOTION object (src/anim/worklets.ts). */
const BAR_MS = MOTION.quickMs;
const BAR_EASE = ease.enter;

export const PROGRESS = '#FFE066';

/** After this many hits you have shown that you know the rule, so it steps aside. */
const KNOWS = 2;

export function Hud({ level, theme, def, progress, target, streak = 0, spares = 0, spent = 0, onPause, height }: {
  level: number; theme: TierTheme; def: GameDef; progress: number; target: number; streak?: number; spares?: number; spent?: number; onPause: () => void; height: number;
}) {
  return (
    <Zoom height={height}>
      <Plate>
        <View style={styles.row}>
          <IconButton icon="pause" label="Pause" onPress={onPause} size={44} />
          <View style={{ flex: 1 }}>
            <Words level={level} theme={theme} def={def} known={progress >= KNOWS} streak={streak} />
          </View>
          <View accessible accessibilityLabel={`Progress ${progress} of ${target}`}>
            <AppText style={styles.count}>
              {progress}
              <AppText style={styles.of} color={palette.textDim}>/{target}</AppText>
            </AppText>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {spares > 0 ? <Hearts of={spares} spent={spent} /> : null}
          <View style={{ flex: 1 }}>
            <Hits progress={progress} target={target} color={PROGRESS} height={8} live />
          </View>
        </View>
      </Plate>
    </Zoom>
  );
}

/** Mistakes the level still forgives. A spent heart stays as an outline, so you see what it cost. */
function Hearts({ of, spent }: { of: number; spent: number }) {
  const left = Math.max(0, of - spent);
  return (
    <View style={{ flexDirection: 'row', gap: 3 }} accessible accessibilityLabel={`${left} of ${of} second chances left`}>
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={{ opacity: i < left ? 1 : 0.3 }}>
          <Icon name="heart" size={14} color={i < left ? '#FF7D90' : palette.white} />
        </View>
      ))}
    </View>
  );
}

/** Phones wrap the rule over two lines; anything wider has room for one line in a bigger size. */
const WIDE = 500;

/** Level and name. Under them the rule, and once you know it, your streak in its place. */
function Words({ level, theme, def, known, streak }: { level: number; theme: TierTheme; def: GameDef; known: boolean; streak: number }) {
  const wide = useScreen().width >= WIDE;
  const rule = useAnimatedStyle(() => ({ opacity: withTiming(known ? 0 : 1, { duration: BAR_MS, easing: BAR_EASE }) }));
  const settle = useAnimatedStyle(() => ({ opacity: withTiming(known && streak >= STREAK_FROM ? 1 : 0, { duration: BAR_MS, easing: BAR_EASE }) }));
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <AppText style={[styles.level, wide && { fontSize: 20 }]} color={theme.primary}>{level}</AppText>
        <View style={styles.hair} />
        <AppText numberOfLines={1} style={[styles.title, wide && styles.titleWide]}>{def.title}</AppText>
      </View>
      <View style={{ height: 30 }}>
        <Animated.View style={rule}>
          <AppText numberOfLines={wide ? 1 : 2} style={[styles.rule, wide && styles.ruleWide]}>{def.rule}</AppText>
        </Animated.View>
        <Animated.View style={[styles.streak, settle]}>
          <Streak n={streak} />
        </Animated.View>
      </View>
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
const STREAK_FROM = 3;
function Streak({ n }: { n: number }) {
  const hot = n >= 20 ? '#FFFFFF' : n >= 10 ? '#FFB84D' : '#FF9A6C';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessible={n >= STREAK_FROM} accessibilityLabel={`Streak ${n}`}>
      <Icon name="bolt" size={14} color={hot} />
      <AppText style={{ ...numeral, fontSize: 15, lineHeight: 19 }} color={hot}>{n} in a row</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: { borderRadius: 20, backgroundColor: 'rgba(16,12,40,0.66)', paddingLeft: 8, paddingRight: 14, paddingTop: 7, paddingBottom: 9, gap: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50 },
  level: { ...numeral, fontSize: 17, lineHeight: 21 },
  hair: { width: 1, height: 13, backgroundColor: 'rgba(255,255,255,0.28)' },
  title: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 20, flexShrink: 1 },
  rule: { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 15 },
  titleWide: { fontSize: 18, lineHeight: 23 },
  ruleWide: { fontSize: 16.5, lineHeight: 22 },
  count: { ...numeral, fontSize: 32, lineHeight: 38, letterSpacing: -0.5 },
  of: { ...numeral, fontSize: 16, letterSpacing: 0 },
  streak: { position: 'absolute', left: 0, top: 3 },
});
