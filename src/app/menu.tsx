/**
 * Main menu: the wordmark, Milli standing in the tier you have reached, one big Play, and
 * three ways to look around. (Dev builds: long-press the wordmark for the debug menu.)
 */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Appear, MOTION } from '@/anim/motion';
import { Audio } from '@/audio';
import { Character } from '@/characters/Character';
import { pickLine } from '@/characters/director';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { plural } from '@/engine/plural';
import { TITLES, unlockedCheckpoints } from '@/engine/progress';
import { tierFor } from '@/engine/tiers';
import { gameForLevel } from '@/games/registry';
import { contentWidth } from '@/stage/layout';
import { useScreen, Zoom } from '@/stage/zoom';
import { clearArrivedKeys, useArrivedKeys } from '@/store/purchases';
import { getSave, useSave } from '@/store/store';
import { fonts, tierThemes } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { Button, IconButton } from '@/ui/Button';
import { Wordmark } from '@/ui/Logo';
import { Journey } from '@/ui/Progress';
import { KeyCount } from '@/ui/Screen';
import { AppText } from '@/ui/Text';
import { TierThemeContext } from '@/ui/ThemeContext';

export default function Menu() {
  const highest = useSave((s) => s.progress.highestReached);
  const theme = tierThemes[tierFor(highest).id];
  return (
    <TierThemeContext.Provider value={theme}>
      <View style={{ flex: 1 }}>
        <Background theme={theme} />
        <Zoom>
          <Front />
        </Zoom>
      </View>
    </TierThemeContext.Provider>
  );
}

function Front() {
  const { width, height, insets } = useScreen();
  const progress = useSave((s) => s.progress);
  const bestRt = useSave((s) => s.stats.bestRt);
  const checkpoint = Math.max(...unlockedCheckpoints(progress.highestReached));
  const fresh = progress.highestReached <= 1 && progress.highestCleared === 0;
  const title = progress.titles.includes('one-human-limit') ? TITLES['one-human-limit'].name : progress.titles.includes('millis-legend') ? TITLES['millis-legend'].name : null;
  const [hello] = useState(() => {
    const p = getSave().progress;
    return pickLine(fresh ? 'welcome' : 'greet', { level: p.highestReached, unlocked: p.unlockedCast, seed: Date.now() % 9973, prefer: 'milli', vars: { checkpoint } });
  });

  // Keys from a payment that took its time. Milli says so once, for long enough to read.
  const arrived = useArrivedKeys();
  useEffect(() => {
    if (!arrived) return;
    const t = setTimeout(clearArrivedKeys, 12000);
    return () => clearTimeout(t);
  }, [arrived]);

  const journey = !fresh && (height >= 700 || width > height);

  // Landscape: the stage on the left, the buttons on the right. Portrait: stacked.
  const side = width > height && height < 600;
  const cw = side ? Math.min(width * 0.42, 420) : contentWidth(width);
  // As large as the room between the name and the buttons allows.
  const mascot = side ? Math.min(height * 0.78, width * 0.4) : Math.min(cw * 1.04, height * 0.46, 520);
  const foot = side ? 0 : Math.max(insets.bottom, 12) + (height > 1000 ? height * 0.06 : 10) + (journey ? 203 : 152);
  const showLine = height >= 620 && !side;
  const wordH = Math.min(cw * 0.2, height * 0.12, 104);
  const centre = side ? width * 0.27 : width / 2;

  useEffect(() => {
    Audio.music('menu');
  }, []);

  return (
      <>
        {/* Milli stands behind their own words, which stand on the buttons. */}
        <View pointerEvents="none" style={{ position: 'absolute', left: centre - mascot / 2, bottom: foot + (showLine ? 46 : -mascot * 0.1) }}>
          <Appear>
            <Character id="milli" expression={hello.line.expression} size={mascot} />
          </Appear>
        </View>

        {showLine ? (
          <View style={{ position: 'absolute', left: centre - cw / 2, width: cw, bottom: foot + 10, alignItems: 'center' }}>
            <Appear delay={MOTION.stagger}>
              <SpeechBubble key={arrived} speaker="milli" text={arrived ? `Your ${plural(arrived, 'key')} just came in!` : hello.text} voice={false} align="center" />
            </Appear>
          </View>
        ) : null}

        <View style={[styles.top, { paddingTop: insets.top + 10, paddingLeft: insets.left + 14, paddingRight: insets.right + 14 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${plural(progress.keys, 'key')}. Open shop`} onPress={() => { Audio.play('ui_tap'); router.push('/shop'); }} hitSlop={8} style={{ minHeight: 48, minWidth: 48, justifyContent: 'center' }}>
            <KeyCount keys={progress.keys} />
          </Pressable>
          <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
        </View>

        <Appear from="above" style={{ position: 'absolute', left: centre - cw / 2, width: cw, top: insets.top + (side ? 12 : Math.max(64, height * 0.09)), alignItems: 'center', gap: 4 }}>
          <Pressable accessibilityRole="header" accessibilityLabel="Millis" delayLongPress={800} onLongPress={__DEV__ ? () => router.push('/debug') : undefined}>
            <Wordmark height={wordH} />
          </Pressable>
          {title ? <AppText variant="heading" sign color="#FFE39A">{title}</AppText> : null}
        </Appear>

        <View style={[styles.bottom, side ? { right: insets.right + 24, width: cw, top: 0, bottom: 0, justifyContent: 'center' } : { left: (width - cw) / 2, width: cw, bottom: Math.max(insets.bottom, 12) + (height > 1000 ? height * 0.06 : 10) }]}>
          {journey ? (
            <View style={{ gap: 7 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <AppText variant="heading" sign><AppText sign style={styles.num}>{progress.highestCleared}</AppText> of 50</AppText>
                {bestRt !== null ? <AppText variant="heading" sign>Best <AppText sign style={styles.num} color="#FFE39A">{Math.round(bestRt)} ms</AppText></AppText> : null}
              </View>
              <Journey cleared={progress.highestCleared} here={progress.highestReached} />
            </View>
          ) : null}
          <Appear delay={MOTION.stagger * 2}>
            <Button
              testID="play"
              label={fresh ? 'Play' : `Play level ${checkpoint}`}
              sublabel={fresh ? 'Level 1: First Spark' : checkpoint < progress.highestReached ? `Your last checkpoint. Best: level ${progress.highestReached}` : gameForLevel(checkpoint).title}
              icon="play"
              variant="gold"
              size="lg"
              onPress={() => router.push({ pathname: '/play', params: { start: String(checkpoint) } })}
            />
          </Appear>
          <Appear delay={MOTION.stagger * 3} style={{ flexDirection: 'row', gap: 10 }}>
            <Button stacked variant="secondary" icon="map" label="Levels" onPress={() => router.push('/map')} style={{ flex: 1 }} />
            <Button stacked variant="secondary" icon="cast" label="Cast" onPress={() => router.push('/cast')} style={{ flex: 1 }} />
            <Button stacked variant="secondary" icon="stats" label="Stats" onPress={() => router.push('/stats')} style={{ flex: 1 }} />
          </Appear>
        </View>
      </>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bottom: { position: 'absolute', gap: 12 },
  num: { fontFamily: fonts.monoBold, fontSize: 18 },
});
