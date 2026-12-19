/** Main menu: the mascot, one big Play/Continue, and the rest of the world around it. */
import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Audio } from '@/audio';
import { Character } from '@/characters/Character';
import { pickLine } from '@/characters/director';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { TITLES, unlockedCheckpoints } from '@/engine/progress';
import { tierFor } from '@/engine/tiers';
import { gameForLevel } from '@/games/registry';
import { contentWidth } from '@/stage/layout';
import { useSave } from '@/store/store';
import { palette, radius, tierThemes, withAlpha } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { Button, IconButton } from '@/ui/Button';
import { Icon, type IconName } from '@/ui/Icon';
import { Wordmark } from '@/ui/Logo';
import { AppText } from '@/ui/Text';
import { TierThemeContext } from '@/ui/ThemeContext';
import { plural } from '@/engine/plural';

export default function Menu() {
  const { width, height } = useWindowDimensions();
  const progress = useSave((s) => s.progress);
  const bestRt = useSave((s) => s.stats.bestRt);
  const tier = tierFor(progress.highestReached);
  const theme = tierThemes[tier.id];
  const checkpoint = Math.max(...unlockedCheckpoints(progress.highestReached));
  const fresh = progress.highestReached <= 1 && progress.highestCleared === 0;
  const greet = useMemo(
    () => pickLine('greet', { level: progress.highestReached, unlocked: progress.unlockedCast, seed: Math.floor(Date.now() / 60000), prefer: 'milli' }),
    [progress.highestReached, progress.unlockedCast],
  );
  const title = progress.titles.includes('one-human-limit') ? TITLES['one-human-limit'].name : progress.titles.includes('millis-legend') ? TITLES['millis-legend'].name : null;
  const cw = contentWidth(width);
  const mascot = Math.min(cw * 0.5, height * 0.22, 220);

  useEffect(() => {
    Audio.music('menu');
  }, []);

  return (
    <TierThemeContext.Provider value={theme}>
      <View style={{ flex: 1 }}>
        <Background theme={theme} />
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={[styles.scroll, { minHeight: height - 40 }]} showsVerticalScrollIndicator={false}>
            <View style={[styles.col, { width: cw }]}>
              <Animated.View entering={FadeInDown.duration(500)} style={styles.topBar}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${plural(progress.keys, 'key')}. Open shop`} onPress={() => router.push('/shop')} style={[styles.chip, { borderColor: withAlpha(palette.gold, 0.4) }]}>
                  <Icon name="key" size={18} color={palette.gold} />
                  <AppText variant="mono" color={palette.gold}>{progress.keys}</AppText>
                </Pressable>
                {title ? (
                  <View style={[styles.chip, { borderColor: withAlpha(palette.gold, 0.5), backgroundColor: withAlpha(palette.gold, 0.12) }]}>
                    <Icon name="trophy" size={16} color={palette.gold} />
                    <AppText variant="label" color={palette.gold}>{title}</AppText>
                  </View>
                ) : (
                  <View style={styles.chip}>
                    <AppText variant="label" color={theme.primary}>{tier.name}</AppText>
                  </View>
                )}
                <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(80).duration(600)} style={{ alignItems: 'center', marginTop: 8 }}>
                <Wordmark height={Math.min(34, cw * 0.08)} />
                <AppText variant="label" color={withAlpha(theme.primary, 0.9)} style={{ marginTop: 10, letterSpacing: 4 }}>
                  50 levels. One human limit.
                </AppText>
              </Animated.View>

              <View style={styles.hero}>
                <Character id="milli" expression={fresh ? 'cheer' : greet.line.expression} size={mascot} tier={tier.id} />
                <View style={{ marginTop: 14, alignSelf: 'stretch', alignItems: 'center' }}>
                  <SpeechBubble speaker={greet.speaker} text={fresh ? 'Hi! I\'m Milli. Tap Play and let\'s find out how fast you really are!' : greet.text} tail="top" compact voice={false} />
                </View>
              </View>

              <Animated.View entering={FadeInUp.delay(150).duration(500)} style={{ gap: 14 }}>
                <Button
                  testID="play"
                  label={fresh ? 'PLAY' : 'CONTINUE'}
                  sublabel={fresh ? 'Level 1 · First Spark' : `Checkpoint · Level ${checkpoint} · ${gameForLevel(checkpoint).title}`}
                  icon="play"
                  size="lg"
                  onPress={() => router.push({ pathname: '/play', params: { start: String(checkpoint) } })}
                />
                <View style={styles.grid}>
                  <Tile icon="map" label="Levels" onPress={() => router.push('/map')} />
                  <Tile icon="cast" label="Cast" onPress={() => router.push('/cast')} />
                  <Tile icon="stats" label="Stats" onPress={() => router.push('/stats')} />
                  <Tile icon="cart" label="Shop" onPress={() => router.push('/shop')} />
                </View>
                {bestRt !== null ? (
                  <AppText variant="caption" color={palette.textMute} align="center">
                    Personal best reaction · <AppText variant="mono" color={theme.primary}>{Math.round(bestRt)} ms</AppText>
                  </AppText>
                ) : null}
                {__DEV__ ? <Button label="Debug menu" icon="bug" variant="ghost" size="sm" onPress={() => router.push('/debug')} /> : null}
              </Animated.View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </TierThemeContext.Provider>
  );
}

function Tile({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Button variant="secondary" size="md" icon={icon} label={label} onPress={onPress} style={{ flexGrow: 1, flexBasis: '45%' }} />
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', paddingVertical: 12 },
  col: { flex: 1, justifyContent: 'space-between', gap: 12 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, height: 40,
    borderRadius: radius.pill, backgroundColor: palette.glass, borderWidth: 1, borderColor: palette.stroke,
  },
  hero: { alignItems: 'center', flex: 1, justifyContent: 'center', paddingVertical: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
