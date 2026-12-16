/** Level map: the whole journey, tier by tier. Checkpoints are start points once reached. */
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Character } from '@/characters/Character';
import { isCheckpoint } from '@/engine/progress';
import { TIERS, tierFor } from '@/engine/tiers';
import { gameForLevel } from '@/games/registry';
import { useSave } from '@/store/store';
import { fonts, palette, radius, tierThemes, withAlpha } from '@/theme/tokens';
import { Icon } from '@/ui/Icon';
import { Screen } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { Audio } from '@/audio';

export default function LevelMap() {
  const p = useSave((s) => s.progress);
  return (
    <Screen title="Levels" subtitle={`Highest reached · ${p.highestReached} · Cleared · ${p.highestCleared}`}>
      <AppText variant="small" color={palette.textDim}>
        Checkpoints (flags) become start points once you reach them. Tap one to start a run there.
      </AppText>
      {TIERS.map((t, ti) => {
        const th = tierThemes[t.id];
        const levels = Array.from({ length: t.lastLevel - t.firstLevel + 1 }, (_, i) => t.firstLevel + i);
        return (
          <Animated.View key={t.id} entering={FadeInUp.delay(ti * 60)} style={[styles.section, { borderColor: withAlpha(th.primary, 0.25) }]}>
            <View style={styles.sectionHead}>
              <View style={[styles.dot, { backgroundColor: th.primary, shadowColor: th.primary }]} />
              <View style={{ flex: 1 }}>
                <AppText variant="heading" color={th.primary}>{t.name}</AppText>
                <AppText variant="caption" color={palette.textDim}>Levels {t.firstLevel}–{t.lastLevel} · {t.tagline}{t.breather ? ' · breathers' : ' · no breathers'}</AppText>
              </View>
            </View>
            <View style={styles.grid}>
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
                    accessibilityLabel={`Level ${l}${reached ? `, ${gameForLevel(l).title}` : ', locked'}${startable ? ', start here' : ''}`}
                    onPress={() => {
                      Audio.play('ui_tap');
                      router.push({ pathname: '/play', params: { start: String(l) } });
                    }}
                    style={({ pressed }) => [
                      styles.node,
                      { borderColor: reached ? withAlpha(th.primary, cp ? 0.9 : 0.45) : palette.stroke, backgroundColor: cleared ? withAlpha(th.primary, 0.14) : 'rgba(255,255,255,0.03)' },
                      startable && { shadowColor: th.primary, shadowOpacity: 0.6, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
                      pressed && { transform: [{ scale: 0.95 }] },
                    ]}
                  >
                    {here ? (
                      <View style={styles.marker}>
                        <Character id="milli" size={34} tier={tierFor(l).id} still expression="cheer" />
                      </View>
                    ) : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <AppText style={{ fontFamily: fonts.monoBold, fontSize: 16 }} color={reached ? palette.text : palette.textMute}>{l}</AppText>
                      {cp ? <Icon name="flag" size={13} color={reached ? th.primary : palette.textMute} /> : null}
                      {!reached ? <Icon name="lock" size={12} color={palette.textMute} /> : null}
                    </View>
                    <AppText variant="micro" color={reached ? palette.textDim : palette.textMute} numberOfLines={1} align="center">
                      {reached ? gameForLevel(l).title : '???'}
                    </AppText>
                    {startable ? <AppText variant="micro" color={th.primary}>START</AppText> : null}
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { borderWidth: 1, borderRadius: radius.lg, padding: 14, backgroundColor: 'rgba(10,12,24,0.55)', gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  node: { width: '31%', flexGrow: 1, minHeight: 64, borderWidth: 1.5, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 8, gap: 2 },
  marker: { position: 'absolute', top: -16, right: -6 },
});
