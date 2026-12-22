/**
 * Main menu: keys and settings, the wordmark, Milli, one big Play, three ways to look
 * around. Nothing else. (Dev builds: long-press the wordmark for the debug menu.)
 */
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Appear, MOTION } from '@/anim/motion';
import { Audio } from '@/audio';
import { Character } from '@/characters/Character';
import { plural } from '@/engine/plural';
import { TITLES, unlockedCheckpoints } from '@/engine/progress';
import { tierFor } from '@/engine/tiers';
import { gameForLevel } from '@/games/registry';
import { contentWidth } from '@/stage/layout';
import { useSave } from '@/store/store';
import { fonts, palette, radius, tierThemes, withAlpha } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { Button, IconButton } from '@/ui/Button';
import { Icon, type IconName } from '@/ui/Icon';
import { Wordmark } from '@/ui/Logo';
import { AppText } from '@/ui/Text';
import { TierThemeContext } from '@/ui/ThemeContext';

export default function Menu() {
  const { width, height } = useWindowDimensions();
  const progress = useSave((s) => s.progress);
  const bestRt = useSave((s) => s.stats.bestRt);
  const tier = tierFor(progress.highestReached);
  const theme = tierThemes[tier.id];
  const checkpoint = Math.max(...unlockedCheckpoints(progress.highestReached));
  const fresh = progress.highestReached <= 1 && progress.highestCleared === 0;
  const title = progress.titles.includes('one-human-limit')
    ? TITLES['one-human-limit'].name
    : progress.titles.includes('millis-legend')
      ? TITLES['millis-legend'].name
      : null;
  const cw = contentWidth(width);
  const mascot = Math.min(cw * 0.52, height * 0.26, 220);
  // Phones keep Play low, where the thumb is. Tablets keep the whole group together.
  const wide = Math.min(width, height) >= 600;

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
              <View style={styles.topBar}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${plural(progress.keys, 'key')}. Open shop`}
                  onPress={() => router.push('/shop')}
                  style={styles.keys}
                  hitSlop={6}
                >
                  <Icon name="key" size={18} color={palette.gold} />
                  <AppText style={{ fontFamily: fonts.monoBold, fontSize: 16 }} color={palette.gold}>
                    {progress.keys}
                  </AppText>
                </Pressable>
                <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
              </View>

              <View style={[styles.body, wide && { justifyContent: 'center', gap: 56 }]}>
                <Appear style={wide ? styles.heroWide : styles.hero}>
                  <Pressable
                    accessibilityRole="header"
                    accessibilityLabel="Millis"
                    delayLongPress={800}
                    onLongPress={__DEV__ ? () => router.push('/debug') : undefined}
                    style={{ alignItems: 'center' }}
                  >
                    <Wordmark height={Math.min(36, cw * 0.085)} />
                  </Pressable>
                  <AppText variant="label" color={palette.textDim} style={{ marginTop: 10 }}>
                    {title ?? '50 levels · one human limit'}
                  </AppText>
                  <View style={{ marginTop: 28 }}>
                    <Character id="milli" expression={fresh ? 'cheer' : 'idle'} size={mascot} />
                  </View>
                  {bestRt !== null ? (
                    <AppText variant="small" color={palette.textDim} style={{ marginTop: 12 }}>
                      Best reaction{' '}
                      <AppText style={{ fontFamily: fonts.monoBold }} color={theme.primary}>
                        {Math.round(bestRt)} ms
                      </AppText>
                    </AppText>
                  ) : null}
                </Appear>

                <Appear delay={MOTION.stagger * 2} style={{ gap: 12 }}>
                  <Button
                    testID="play"
                    label={fresh ? 'Play' : 'Continue'}
                    sublabel={fresh ? 'Level 1 · First Spark' : `Level ${checkpoint} · ${gameForLevel(checkpoint).title}`}
                    icon="play"
                    size="lg"
                    onPress={() =>
                      router.push({
                        pathname: '/play',
                        params: { start: String(checkpoint) },
                      })
                    }
                  />
                  <View style={styles.row}>
                    <Tile icon="map" label="Levels" onPress={() => router.push('/map')} />
                    <Tile icon="cast" label="Cast" onPress={() => router.push('/cast')} />
                    <Tile icon="stats" label="Stats" onPress={() => router.push('/stats')} />
                  </View>
                </Appear>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </TierThemeContext.Provider>
  );
}

function Tile({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return <Button variant="secondary" size="md" icon={icon} label={label} onPress={onPress} style={{ flex: 1 }} />;
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', paddingVertical: 12 },
  col: { flex: 1, gap: 20, paddingBottom: 8 },
  body: { flex: 1, justifyContent: 'space-between', gap: 20 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  keys: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: withAlpha(palette.gold, 0.08),
    borderWidth: 1,
    borderColor: withAlpha(palette.gold, 0.25),
  },
  hero: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  heroWide: { alignItems: 'center' },
  row: { flexDirection: 'row', gap: 10 },
});
