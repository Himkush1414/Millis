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
import { fonts, palette, type TierTheme } from '@/theme/tokens';
import { IconButton } from '@/ui/Button';
import { AppText } from '@/ui/Text';

export function Hud({ level, theme, def, progress, target, onPause, height, top }: {
  level: number; tier: TierInfo; theme: TierTheme; def: GameDef; progress: number; target: number; onPause: () => void; height: number; top: number;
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

const styles = StyleSheet.create({
  hud: { paddingHorizontal: 16, justifyContent: 'center', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  track: { height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fill: { height: 3, width: '100%', transformOrigin: 'left' },
});
