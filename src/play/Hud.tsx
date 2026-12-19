/** In-game HUD: level + tier, game title, progress meter, pause; and the bottom rule chip. */
import { StyleSheet, View } from 'react-native';
import Animated, { withSpring } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import type { TierInfo } from '@/engine/tiers';
import type { GameDef } from '@/games/kit/types';
import { palette, radius, withAlpha, type TierTheme } from '@/theme/tokens';
import { IconButton } from '@/ui/Button';
import { AppText } from '@/ui/Text';

export function Hud({ level, tier, theme, def, progress, target, onPause, height, top }: {
  level: number; tier: TierInfo; theme: TierTheme; def: GameDef; progress: number; target: number; onPause: () => void; height: number; top: number;
}) {
  const k = Math.min(1, progress / Math.max(1, target));
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: withSpring(Math.max(0.001, k), { damping: 16, stiffness: 160 }) }] }));
  return (
    <View style={[styles.hud, { height, paddingTop: top }]}>
      <IconButton icon="pause" label="Pause" onPress={onPause} size={42} />
      <View style={{ flex: 1, marginHorizontal: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={[styles.levelBadge, { backgroundColor: withAlpha(theme.primary, 0.16), borderColor: withAlpha(theme.primary, 0.5) }]}>
            <AppText variant="mono" color={theme.primary} style={{ fontSize: 13 }}>
              LV {level}
            </AppText>
          </View>
          <AppText variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
            {def.title}
          </AppText>
        </View>
        <View style={styles.meterTrack} accessibilityLabel={`Progress ${progress} of ${target}`}>
          <Animated.View style={[styles.meterFill, { backgroundColor: theme.primary, shadowColor: theme.primary }, fill]} />
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', minWidth: 56 }}>
        <AppText variant="mono" style={{ fontSize: 18 }}>
          {progress}
          <AppText variant="mono" color={palette.textMute}>/{target}</AppText>
        </AppText>
        <AppText variant="micro" color={withAlpha(theme.primary, 0.9)}>{tier.name.toUpperCase()}</AppText>
      </View>
    </View>
  );
}

export function RuleChip({ text, theme, bottom }: { text: string; theme: TierTheme; bottom: number }) {
  return (
    <View pointerEvents="none" style={[styles.ruleWrap, { paddingBottom: bottom }]}>
      <View style={[styles.rule, { borderColor: withAlpha(theme.primary, 0.3) }]}>
        <AppText variant="small" color={palette.textDim} align="center" numberOfLines={2}>
          {text}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hud: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  levelBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm, borderWidth: 1 },
  meterTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 7, overflow: 'hidden' },
  meterFill: { height: 6, borderRadius: 3, width: '100%', transformOrigin: 'left', shadowOpacity: 0.8, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  ruleWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 16 },
  rule: { backgroundColor: 'rgba(10,12,24,0.7)', borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 6, maxWidth: 560 },
});
