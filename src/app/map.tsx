/**
 * Level map: fifty numbers in five tiers. Cleared levels are filled, your current level is
 * outlined, and checkpoints carry a small bar. A reached checkpoint starts a run there.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Appear, MOTION } from '@/anim/motion';
import { Audio } from '@/audio';
import { isCheckpoint } from '@/engine/progress';
import { TIERS } from '@/engine/tiers';
import { gameForLevel } from '@/games/registry';
import { useSave } from '@/store/store';
import { fonts, palette, radius, tierThemes, withAlpha } from '@/theme/tokens';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';

export default function LevelMap() {
  const p = useSave((s) => s.progress);
  const [gridW, setGridW] = useState(0);
  // Five per row at a fixed size, so short rows never stretch.
  const tile = gridW > 0 ? Math.floor((gridW - GAP * (COLS - 1)) / COLS) : 0;
  return (
    <Screen title="Levels" subtitle={`Reached ${p.highestReached} of 50`}>
      <AppText variant="small" color={palette.textDim}>Tap a checkpoint you have reached to start from it.</AppText>
      {TIERS.map((t, ti) => {
        const th = tierThemes[t.id];
        const levels = Array.from({ length: t.lastLevel - t.firstLevel + 1 }, (_, i) => t.firstLevel + i);
        return (
          <Appear key={t.id} delay={ti * MOTION.stagger} style={{ gap: 10, marginTop: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <AppText variant="heading" color={th.primary}>{t.name}</AppText>
              <AppText variant="caption" color={palette.textMute}>
                {t.firstLevel}–{t.lastLevel}{t.breather ? '' : ' · no breathers'}
              </AppText>
            </View>
            <View style={styles.grid} onLayout={ti === 0 ? (e) => setGridW(e.nativeEvent.layout.width) : undefined}>
              {levels.map((l) => {
                const reached = l <= p.highestReached;
                const cleared = l <= p.highestCleared;
                const cp = isCheckpoint(l);
                const startable = reached && cp;
                const here = l === p.highestReached;
                return (
                  <Pressable
                    key={l}
                    disabled={!startable}
                    accessibilityRole="button"
                    accessibilityLabel={`Level ${l}${reached ? `, ${gameForLevel(l).title}` : ', not reached'}${cp ? ', checkpoint' : ''}${startable ? ', start here' : ''}`}
                    onPress={() => {
                      Audio.play('ui_tap');
                      router.push({ pathname: '/play', params: { start: String(l) } });
                    }}
                    style={({ pressed }) => [
                      styles.node,
                      { width: tile || '18%', height: Math.min(64, tile ? tile * 0.86 : 56) },
                      cleared && { backgroundColor: withAlpha(th.primary, 0.16), borderColor: 'transparent' },
                      here && { borderColor: th.primary, borderWidth: 2 },
                      !reached && { opacity: 0.5 },
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <AppText style={{ fontFamily: fonts.monoBold, fontSize: 16 }} color={reached ? palette.text : palette.textMute}>{l}</AppText>
                    {cp ? <View style={[styles.cpBar, { backgroundColor: reached ? th.primary : palette.textMute }]} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </Appear>
        );
      })}
    </Screen>
  );
}

const COLS = 5;
const GAP = 8;

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  node: {
    borderRadius: radius.sm + 2,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(17,19,32,0.6)',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  cpBar: { width: 14, height: 3, borderRadius: 2 },
});
